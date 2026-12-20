"""Opt-in connections. Tokens and conversations live only in this process."""
import json,re,datetime as dt,threading,os
from pathlib import Path
from gi.repository import GLib
ENDPOINTS={'Google':'https://generativelanguage.googleapis.com/v1beta/openai/',
           'Groq':'https://api.groq.com/openai/v1/',
           'OpenRouter':'https://openrouter.ai/api/v1/'}
auth=None
lock=threading.Lock()
def chat(v):
    import requests
    provider,key,model,messages=v
    if not key.strip() or not re.fullmatch(r'[\w./:@-]{1,160}',model):raise ValueError('Enter an API key and a model ID')
    r=requests.post(ENDPOINTS[provider]+'chat/completions',
        headers={'Authorization':'Bearer '+key.strip()},json={'model':model,'messages':messages[-16:]},
        timeout=(8,90),allow_redirects=False)
    if r.status_code!=200:raise ValueError(f'{provider} returned HTTP {r.status_code}. Check key, model and quota.')
    return r.json()['choices'][0]['message']['content']

def date(value):
    return dt.datetime.fromisoformat(value).astimezone().isoformat()

def calendar(v):
    global auth
    from google_auth_oauthlib.flow import InstalledAppFlow
    from google.auth.transport.requests import AuthorizedSession
    op,month,event=v
    if op=='off':
        auth=None
        return dict(connected=False,events=[])
    if op=='connect':
        path=Path(GLib.get_user_config_dir())/'uide/google.json'
        if not path.is_file():raise ValueError('Save a Google Desktop OAuth client as ~/.config/uide/google.json first.')
        d=json.loads(path.read_text())['installed']
        d.update(auth_uri='https://accounts.google.com/o/oauth2/auth',token_uri='https://oauth2.googleapis.com/token')
        flow=InstalledAppFlow.from_client_config({'installed':d},['https://www.googleapis.com/auth/calendar.events'],autogenerate_code_verifier=True)
        auth=flow.run_local_server(host='127.0.0.1',port=0,timeout_seconds=150,authorization_prompt_message=None)
    if not auth:raise ValueError('Connect Google Calendar first')
    start=dt.date.fromisoformat(month+'-01')
    end=(start+dt.timedelta(days=32)).replace(day=1)
    url='https://www.googleapis.com/calendar/v3/calendars/primary/events'
    with AuthorizedSession(auth) as s:
        if op=='add':
            payload=dict(summary=event['title'],start={'dateTime':date(event['start'])},end={'dateTime':date(event['end'])})
            r=s.post(url,json=payload,timeout=20)
            if not r.ok:raise ValueError('Google rejected event · '+str(r.status_code))
        params=dict(timeMin=date(str(start)),timeMax=date(str(end)),singleEvents='true',orderBy='startTime',maxResults=2500)
        events=[]
        while True:
            r=s.get(url,params=params,timeout=20)
            if not r.ok:raise ValueError('Calendar HTTP '+str(r.status_code)+' · reconnect or check Calendar API')
            result=r.json()
            for item in result.get('items',[]):
                def stamp(x):
                    if 'date' in x:return x['date']
                    return dt.datetime.fromisoformat(x['dateTime']).astimezone().strftime('%Y-%m-%dT%H:%M')
                events.append(dict(title=item.get('summary','Busy'),start=stamp(item['start']),end=stamp(item['end']),google=True))
            if not result.get('nextPageToken'):break
            params['pageToken']=result['nextPageToken']
    return dict(connected=True,events=events,month=month)

def dispatch(k,v,emit):
    try:
        if k=='ask':data=chat(v)
        else:
            with lock:data=calendar(v)
        emit(k+'Result',data)
    except Exception as e:
        msg=str(e) if type(e) is ValueError and str(e).startswith(('Google','Calendar','Save a','Connect ','Groq','OpenRouter','Enter ')) else 'Check connection, authorization and configuration.'
        emit(k+'Error',msg)
