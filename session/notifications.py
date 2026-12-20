from gi.repository import Gio, GLib
BUS='org.freedesktop.Notifications'
PATH='/org/freedesktop/Notifications'
XML="""<node><interface name="org.freedesktop.Notifications">
<method name="GetCapabilities"><arg type="as" direction="out"/></method>
<method name="GetServerInformation"><arg type="s" direction="out"/><arg type="s" direction="out"/><arg type="s" direction="out"/><arg type="s" direction="out"/></method>
<method name="CloseNotification"><arg type="u" direction="in"/></method>
<method name="Notify"><arg type="s" direction="in"/><arg type="u" direction="in"/><arg type="s" direction="in"/><arg type="s" direction="in"/><arg type="s" direction="in"/><arg type="as" direction="in"/><arg type="a{sv}" direction="in"/><arg type="i" direction="in"/><arg type="u" direction="out"/></method>
<signal name="NotificationClosed"><arg type="u"/><arg type="u"/></signal>
</interface></node>"""
def register(emit):
    ids=set()
    serial=0
    def close(bus,n,reason):
        if n in ids:
            ids.remove(n)
            bus.emit_signal(None,PATH,BUS,'NotificationClosed',GLib.Variant('(uu)',(n,reason)))
        return False
    def method(bus,sender,path,iface,name,params,call):
        nonlocal serial
        args=params.unpack()
        answer=None
        if name=='GetCapabilities':answer=GLib.Variant('(as)',(['body'],))
        elif name=='GetServerInformation':answer=GLib.Variant('(ssss)',('UIDE','UIDE','0.1','1.2'))
        elif name=='Notify':
            serial+=1
            n=args[1] if args[1] in ids else serial
            ids.add(n)
            emit('notification',[args[0][:80]+' · '+args[3][:200],args[4][:1200]])
            answer=GLib.Variant('(u)',(n,))
            if args[7]!=0:GLib.timeout_add(5000 if args[7]<0 else args[7],close,bus,n,1)
        elif name=='CloseNotification':close(bus,args[0],3)
        call.return_value(answer)
    def acquired(bus,name):
        bus.register_object(PATH,Gio.DBusNodeInfo.new_for_xml(XML).interfaces[0],method,None,None)
    return Gio.bus_own_name(Gio.BusType.SESSION,BUS,Gio.BusNameOwnerFlags.NONE,acquired,None,None)
