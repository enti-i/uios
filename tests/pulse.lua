-- Lua regression fixture. No desktop session required.
local props={speed=1,volume=76,['idle-active']=true,['media-title']='Aurora / a song',duration=175,['time-pos']=55,
 ['playlist']={{filename='A.mp4'},{filename='B.flac'}},['playlist-pos']=0,
 ['track-list']={{type='audio',id=1,selected=true,lang='en'},{type='sub',id=2,lang='de'}},
 ['chapter-list']={{time=47,title='Scene 1'}}}
local keys,events,commands,render={},{},{}
local x,y=0,0
local overlay={update=function()end,remove=function()end}
local function get(k,d) if k=="mouse-pos" then return {x=x,y=y} end if props[k]==nil then return d end return props[k] end
local function set(k,v)props[k]=v end
package.loaded.mp={get_property=get,get_property_number=get,get_property_bool=get,get_property_native=get,
 set_property_number=set,set_property_bool=set,set_property=set,
 get_time=function()return 1 end,get_osd_size=function()return 1000,620 end,get_mouse_pos=function()return x,y end,
 create_osd_overlay=function()return overlay end,register_event=function(k,f)events[k]=f end,
 add_forced_key_binding=function(k,n,f)keys[k]=f end,add_periodic_timer=function(t,f)render=f end,
 commandv=function(...)commands[#commands+1]={...}end,
 command_native_async=function(req,fn)fn(true,{status=0,stdout=req.args[3]})end}
package.loaded['mp.utils']={split_path=function(s)return '',s end,
 parse_json=function(s)if s=='subtitles' then return {'/tmp/words.srt'}else return {'/tmp/test 1.mkv','/tmp/test 2.flac'}end end}
dofile('player/pulse.lua')
local function click(a,b)x=a;y=b;keys.MBTN_LEFT({event="press"})end
local function last(c,v) local z=commands[#commands];assert(z and z[1]==c and (not v or z[2]==v),table.concat(z or {},'/'))end
local function shot(name)
 if not os.getenv('PULSE_PREVIEW') then return end
 local f=assert(io.open(os.getenv('PULSE_PREVIEW')..'/'..name..'.txt','w'))
 f:write(overlay.data);f:close()
end
render();assert(overlay.data:find('Open files'));shot('start')
keys['Ctrl+o']();last('loadfile','/tmp/test 2.flac')
assert(commands[1][3]=='replace' and commands[2][3]=='append-play')
props['idle-active']=false;events['file-loaded']();render()
click(500,540);last('seek','50.0')
keys.MBTN_LEFT({event='down'});x=697;keys.MOUSE_MOVE();keys.MBTN_LEFT({event='up'});last('seek','75.0')
click(710,30);assert(overlay.data:find('B.flac'));shot('queue')
click(800,288);last('playlist-play-index','1')
click(920,288);last('playlist-move','1');click(965,288);last('playlist-remove','1')
click(803,27);assert(overlay.data:find('Scene 1'));shot('tracks')
click(805,134);last('sub-add','/tmp/words.srt')
click(805,248);assert(props.sid==2)
click(920,29);assert(overlay.data:find('Brightness'));shot('adjust')
click(956,133);assert(props.speed==1.1)
click(780,133);assert(props.speed==1)
keys.ESC();click(40,585);last('playlist-prev')
click(970,580);last('cycle','fullscreen')
print('Pulse controls PASS')
