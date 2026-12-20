-- Pulse, UIDE's native player interface. Each action uses the mpv client API.
local mp=require 'mp'
local utils=require 'mp.utils'
local overlay=mp.create_osd_overlay('ass-events')
local get,num,flag=mp.get_property,mp.get_property_number,mp.get_property_bool
local cmd=mp.commandv
local mode,offset,visibleUntil,picking="",0,0,false
local w,h,scale,lines,hits,mx,my
local blue,ink,muted,white='FFBE59','291B12','EAD5C2','FFFFFF'
local function clock(t)
    t=math.floor(math.max(0,t or 0))
    if t<3600 then return string.format('%d:%02d',math.floor(t/60),t%60) end
    return string.format('%d:%02d:%02d',math.floor(t/3600),math.floor(t/60)%60,t%60)
end
local function clean(s,limit)
    s=tostring(s or ''):gsub('[%c]',' '):gsub('\\','／'):gsub('{','('):gsub('}',')')
    local out,n={},0
    for ch in s:gmatch('[%z\1-\127\194-\244][\128-\191]*') do
        n=n+(#ch>=3 and 1.65 or 1)
        if n>limit then out[#out+1]='…';break end
        out[#out+1]=ch
    end
    return table.concat(out)
end
local function path(d,c,alpha)
    lines[#lines+1]=string.format('{\\an7\\pos(0,0)\\bord0\\shad0\\1c&H%s&\\1a&H%02X&\\p1}%s',c,alpha or 0,d)
end
local function rect(x,y,a,b,c,alpha)
    if a<=0 or b<=0 then return end
    path(string.format('m %.1f %.1f l %.1f %.1f %.1f %.1f %.1f %.1f',x,y,x+a,y,x+a,y+b,x,y+b),c,alpha)
end
local function rounded(x,y,a,b,r,c)
    -- Cubic corners use the same coordinates as the control hit tests.
    local X,Y,k=x+a,y+b,r*.45
    local points={'m',x+r,y,'l',X-r,y,'b',X-k,y,X,y+k,X,y+r,
        'l',X,Y-r,'b',X,Y-k,X-k,Y,X-r,Y,'l',x+r,Y,
        'b',x+k,Y,x,Y-k,x,Y-r,'l',x,y+r,'b',x,y+k,x+k,y,x+r,y}
    for i,n in ipairs(points) do if type(n)=='number' then points[i]=string.format('%.1f',n) end end
    path(table.concat(points,' '),c)
end
local function label(x,y,s,size,c,limit,anchor)
    lines[#lines+1]=string.format('{\\an%d\\pos(%.1f,%.1f)\\fnInter\\fs%d\\bord0\\shad0\\1c&H%s&}%s',anchor or 4,x,y,size,c or white,clean(s,limit or 80))
end
local function inside(x,y,a,b)
    return mx>=x and mx<=x+a and my>=y and my<=y+b
end
local function hit(x,y,a,b,fn)
    hits[#hits+1]={x,y,a,b,fn}
end
local function button(x,y,a,s,fn,on)
    rounded(x,y,a,34,7,on and blue or inside(x,y,a,34) and '896444' or '493527')
    local cx,cy,c=x+a/2,y+17,on and ink or white
    local function triangle(dx,dir)
        local ax=cx+dx-5*dir
        path(string.format('m %.1f %.1f l %.1f %.1f %.1f %.1f',ax,cy-8,ax+12*dir,cy,ax,cy+8),c)
    end
    if s=='Play' then triangle(0,1)
    elseif s=='Pause' then rect(cx-6,cy-8,4,16,c);rect(cx+2,cy-8,4,16,c)
    elseif s=='Stop' then rounded(cx-7,cy-7,14,14,2,c)
    elseif s=='Prev' or s=='Next' then
        local sign=s=='Prev' and -1 or 1
        triangle(-2*sign,sign);rect(cx+8*sign-1,cy-8,2,16,c)
    elseif s=='Full' or s=='Exit' then
        for _,ix in ipairs({-1,1}) do for _,jy in ipairs({-1,1}) do
            local i,j=ix,jy
            local dx,dy=cx+i*10,cy+j*7
            if s=='Exit' then dx,dy=cx+i*4,cy+j*2;i=-i;j=-j end
            rect(dx-(i==1 and 6 or 0),dy-1,7,2,c);rect(dx-1,dy-(j==1 and 5 or 0),2,6,c)
        end end
    else
        local icons={Open='▰',Queue='☰',Tracks='♫',Adjust='☷',Stream='◎',Repeat='↻'}
        if icons[s] then label(x+15,cy,icons[s],17,c,3,5) end
        label(cx+(icons[s] and 9 or 0),cy,s,16,c,math.max(1,a/9),5)
    end
    hit(x,y,a,34,fn)
end
local function toggle(name)
    mode=mode==name and '' or name
    offset=0
end
local function play()
    if flag('eof-reached') then cmd('seek','0','absolute');mp.set_property_bool('pause',false)
    else cmd('cycle','pause') end
end
local function chooser(kind)
    if picking then return end
    picking=true
    local wasfull=flag('fullscreen')
    if wasfull then mp.set_property_bool('fullscreen',false) end
    mp.command_native_async({name='subprocess',args={'/usr/bin/python3',(os.getenv('UIDE_PULSE_DIR') or '/usr/local/lib/uide/player')..'/choose.py',kind},
        playback_only=false,capture_stdout=true,capture_stderr=true},function(ok,r)
        picking=false
        if wasfull then mp.set_property_bool('fullscreen',true) end
        if not ok or not r or r.status~=0 then mp.osd_message('Unable to open chooser',4);if r then print(r.stderr) end;return end
        local files=utils.parse_json((r.stdout or ''):match('[^\r\n]+[\r\n]*$') or '') or {}
        for i,file in ipairs(files) do
            if kind=='subtitles' then cmd('sub-add',file,'select')
            else
                local first=i==1 and (kind~='add' or flag('idle-active'))
                cmd('loadfile',file,first and 'replace' or 'append-play')
                if first then mp.set_property_bool('pause',false) end
            end
        end
        visibleUntil=mp.get_time()+3
    end)
end
local function adjust(p,n,low,high)
    mp.set_property_number(p,math.max(low,math.min(high,num(p,0)+n)))
end
local function panel()
    local x=math.max(10,w-406)
    local y=70
    local a=w-x-14
    local b=h-186
    rect(x,y,a,b,ink,6)
    label(x+16,y+24,mode,21,blue)
    button(x+a-50,y+7,40,'×',function()mode='' end)
    local rows={}
    local function row(s,f,on) rows[#rows+1]={s,f,on} end
    if mode=='Queue' then
        row('+ Add files',function()chooser('add')end)
        row('Shuffle queue',function()cmd('playlist-shuffle')end)
        row('Clear upcoming files',function()cmd('playlist-clear')end)
        for i,p in ipairs(mp.get_property_native('playlist',{})) do
            local idx=i-1
            local _,base=utils.split_path(p.filename or '')
            rows[#rows+1]={i..'   '..(p.title or base),
                function()cmd('playlist-play-index',tostring(idx));mp.set_property_bool('pause',false)end,
                idx==num('playlist-pos'),
                function()if idx>0 then cmd('playlist-move',tostring(idx),tostring(idx-1))end end,
                function()cmd('playlist-remove',tostring(idx))end}
        end
    elseif mode=='Tracks' then
        row('Open subtitle file',function()chooser('subtitles')end)
        row('Subtitles off',function()mp.set_property('sid','no')end,get('sid')=='no')
        for _,track in ipairs(mp.get_property_native('track-list',{})) do
            local prop=({audio='aid',sub='sid',video='vid'})[track.type]
            if prop then
                local id=track.id
                row(track.type..' '..id..'   '..(track.lang or '')..' '..(track.title or track.codec or ''),function()mp.set_property_number(prop,id)end,track.selected)
            end
        end
        for i,ch in ipairs(mp.get_property_native('chapter-list',{})) do
            local n=i-1
            row(clock(ch.time)..'  '..(ch.title or 'Chapter '..i),function()mp.set_property_number('chapter',n)end,num('chapter')==n)
        end
    elseif mode=='Adjust' then
        for _,o in ipairs({{'Speed','speed',.1,.25,4,1},{'Subtitle delay','sub-delay',.1,-30,30,0},
          {'Audio delay','audio-delay',.1,-30,30,0},{'Subtitle size','sub-scale',.1,.4,3,1},
          {'Brightness','brightness',5,-100,100,0},{'Contrast','contrast',5,-100,100,0},
          {'Saturation','saturation',5,-100,100,0},{'Gamma','gamma',5,-100,100,0},
          {'Zoom','video-zoom',.1,-1,3,0},{'Rotation','video-rotate',90,0,270,0}}) do
            local prop,step,lo,hi,reset=o[2],o[3],o[4],o[5],o[6]
            rows[#rows+1]={o[1]..'   '..string.format('%.2f',num(prop,reset)),
                function()mp.set_property_number(prop,reset)end,false,
                function()adjust(prop,-step,lo,hi)end,function()adjust(prop,step,lo,hi)end}
        end
        row('Aspect ratio    '..get('video-aspect-override','Auto'),function()cmd('cycle-values','video-aspect-override','-1','16:9','4:3','2.35:1')end)
        row('Screenshot',function()cmd('screenshot','subtitles')end)
        row('Set loop A / B / clear',function()cmd('ab-loop')end)
        row('Frame forward',function()cmd('frame-step')end)
        row('Frame back',function()cmd('frame-back-step')end)
    end
    local count=math.max(1,math.floor((b-92)/38))
    offset=math.min(math.max(0,offset),math.max(0,#rows-count))
    for j=1,math.min(count,#rows-offset) do
        local r=rows[offset+j]
        local top=y+48+38*(j-1)
        button(x+10,top,a-(r[4] and 104 or 20),r[1],r[2],r[3])
        if r[4] then button(x+a-90,top,36,mode=='Queue' and '↑' or '−',r[4]);button(x+a-48,top,36,mode=='Queue' and '×' or '+',r[5]) end
    end
    if #rows>count then
        button(x+10,y+b-40,72,'Up',function()offset=offset-count end)
        label(x+a/2,y+b-23,(offset+1)..' – '..math.min(offset+count,#rows)..' / '..#rows,15,muted,24,5)
        button(x+a-90,y+b-40,80,'Down',function()offset=offset+count end)
    end
end
local function dimensions()
    local W,H=mp.get_osd_size()
    if not W or W<=1 or H<=1 then return false end
    scale=math.min(W/852,H/570,math.max(1,H/740))
    w,h=math.floor(W/scale),math.floor(H/scale)
    local mouse=mp.get_property_native("mouse-pos",{})
    mx,my=mouse.x,mouse.y
    mx,my=(mx or -1)/scale,(my or -1)/scale
    return true
end
local previous=''
local function draw()
    if not dimensions() then return end
    local idle=flag('idle-active',true)
    local pause=flag('pause')
    local audio=not get('video-format')
    if mode=='' and not idle and not pause and not audio and mp.get_time()>visibleUntil then
        if previous~='' then overlay:remove();previous='';hits={} end
        return
    end
    lines,hits={},{}
    local title=idle and '' or get('media-title','')
    local t,d=num('time-pos',0),num('duration',0)
    if idle then t,d=0,0 end
    if idle or audio then
        rect(0,0,w,h,'24160F')
        for i=0,38 do
            local f=(i-19)/19
            local size=10+math.exp(-3*f*f)*(24+49*(.5+.5*math.cos(1.1*i+3*t)))
            rounded(w/2-231+i*12,h*.39-size/2,6,size,3,i<20 and 'FFB533' or 'E8927C')
        end
        label(w/2,h*.54,idle and 'Pulse' or title,38,white,w/23,5)
        label(w/2,h*.54+44,idle and 'Drop music or video here, or open a network stream' or get('metadata/by-key/Artist','UIOS Pulse'),18,muted,65,5)
        if idle then button(w/2-85,h*.54+78,170,'Open files',function()chooser('open')end,true) end
    end
    rect(0,0,w,58,ink,16)
    label(22,29,'Pulse',24,blue)
    label(110,29,title,17,white,math.max(4,(w-628)/10))
    local x=w-495
    button(x,12,84,'Open',function()chooser('open')end)
    button(x+90,12,88,'Stream',function()chooser('stream')end)
    for i,name in ipairs({'Queue','Tracks','Adjust'}) do
        local v=name
        button(x+184+(i-1)*100,12,94,v,function()toggle(v)end,mode==v)
    end
    rect(0,h-102,w,102,ink,7)
    label(18,h-80,clock(t),16,white)
    label(w-18,h-80,idle and '0:00' or d>0 and clock(d) or 'Live',16,muted,14,6)
    rect(106,h-82,w-212,5,'675544')
    if d>0 then
        local pos=math.min(1,math.max(0,t/d))
        rect(106,h-82,(w-212)*pos,5,blue)
        rounded(99+(w-212)*pos,h-87,14,14,7,white)
        hit(106,h-97,w-212,32,function()cmd('seek',tostring(100*(mx-106)/(w-212)),'absolute-percent+exact')end)
    end
    local y=h-54
    button(16,y,58,'Prev',function()cmd('playlist-prev','weak')end)
    button(80,y,54,'−10',function()cmd('seek','-10')end)
    button(140,y,82,(pause or idle) and 'Play' or 'Pause',function()if idle then chooser('open') else play()end end,true)
    button(228,y,54,'+10',function()cmd('seek','10')end)
    button(288,y,58,'Next',function()cmd('playlist-next','weak')end)
    button(352,y,60,'Stop',function()cmd('stop')end)
    button(418,y,78,'Repeat',function()cmd('cycle-values','loop-file','inf','no')end,get('loop-file')=='inf')
    button(w-344,y,72,string.format('%.2fx',num('speed',1)),function()cmd('cycle-values','speed','1','1.25','1.5','2','0.5','0.75')end)
    button(w-266,y,42,'−',function()adjust('volume',-5,0,130)end)
    button(w-218,y,80,flag('mute') and 'Muted' or math.floor(num('volume',0))..'%',function()cmd('cycle','mute')end)
    button(w-132,y,42,'+',function()adjust('volume',5,0,130)end)
    button(w-84,y,68,flag('fullscreen') and 'Exit' or 'Full',function()cmd('cycle','fullscreen')end)
    if mode~='' then panel() end
    local data=table.concat(lines,'\n')
    if data~=previous or overlay.res_x~=w or overlay.res_y~=h then
        overlay.res_x=w;overlay.res_y=h;overlay.data=data;overlay:update();previous=data
    end
end
local function wake()
    visibleUntil=mp.get_time()+2.8
end
local function bind(key,fn)
    mp.add_forced_key_binding(key,'pulse-'..key,function()wake();fn();draw()end)
end
local scrubbing=false
local function scrub(final)
    if not dimensions() or num('duration',0)<=0 then return end
    local pc=math.max(0,math.min(100,100*(mx-106)/(w-212)))
    cmd('seek',tostring(pc),final and 'absolute-percent+exact' or 'absolute-percent+keyframes')
end
mp.add_forced_key_binding('MOUSE_MOVE','pulse-pointer',function()
    wake()
    if scrubbing then scrub(false) end
end)
mp.add_forced_key_binding('MBTN_LEFT','pulse-left',function(ev)
    wake()
    if not dimensions() then return end
    if ev.event=='down' then
        scrubbing=num('duration',0)>0 and inside(106,h-97,w-212,32)
        if scrubbing then scrub(false) end
        return
    elseif ev.event=='up' and scrubbing then
        scrubbing=false
        if not ev.canceled then scrub(true) end
        return
    elseif ev.canceled or (ev.event~='up' and ev.event~='press') then return end
    draw()
    for i=#(hits or {}),1,-1 do
        local b=hits[i]
        if inside(b[1],b[2],b[3],b[4]) then b[5]();draw();return end
    end
    if mode~='' then mode='' elseif not flag('idle-active') then play() end
    draw()
end,{complex=true})
bind('MBTN_RIGHT',function()toggle('Adjust')end)
bind('Ctrl+o',function()chooser('open')end)
bind('Ctrl+l',function()toggle('Queue')end)
bind('Ctrl+n',function()chooser('stream')end)
bind('Ctrl+s',function()chooser('subtitles')end)
bind('ESC',function()if mode~='' then mode='' else mp.set_property_bool('fullscreen',false)end end)
bind('SPACE',function()if flag('idle-active') then chooser('open') else play() end end)
bind('f',function()cmd('cycle','fullscreen')end)
mp.register_event('file-loaded',function()wake();mode='' end)
mp.register_event('end-file',function(ev)if ev.reason=='error' then mp.osd_message('Cannot play this media',4) end end)
wake()
mp.add_periodic_timer(.08,draw)
