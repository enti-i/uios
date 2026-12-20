"""Native chooser. Return JSON, never shell commands."""
import sys,json,gi
from urllib.parse import urlsplit
gi.require_version('Gtk','4.0')
from gi.repository import Gtk,GLib
Gtk.init()
mode=sys.argv[1]
loop=GLib.MainLoop()
result=[]
if mode=='stream':
    dialog=Gtk.Window(title='Pulse · Open network stream',default_width=500)
    area=Gtk.Box(orientation=Gtk.Orientation.VERTICAL,spacing=12,margin_top=18,margin_bottom=18,margin_start=18,margin_end=18)
    field=Gtk.Entry(placeholder_text='https://…')
    area.append(field)
    button=Gtk.Button(label='Play stream')
    area.append(button)
    dialog.set_child(area)
    def accept(*args):
        text=field.get_text().strip()
        try:
            u=urlsplit(text)
            if u.scheme in ('http','https','rtsp') and u.hostname and not u.username and not any(c.isspace() for c in text):
                result.append(text)
                loop.quit()
                return
        except ValueError:pass
        button.set_label('Enter a valid HTTP, HTTPS or RTSP address')
    field.connect('activate',accept)
    button.connect('clicked',accept)
    dialog.connect('close-request',lambda *_:loop.quit() or False)
    dialog.present()
else:
    dialog=Gtk.FileChooserDialog(title='Pulse · '+mode,action=Gtk.FileChooserAction.OPEN)
    dialog.add_button('Cancel',Gtk.ResponseType.CANCEL)
    dialog.add_button('Open',Gtk.ResponseType.ACCEPT)
    dialog.set_default_response(Gtk.ResponseType.ACCEPT)
    dialog.set_default_size(850,560)
    dialog.set_select_multiple(mode!='subtitles')
    def respond(d,code):
        if code==Gtk.ResponseType.ACCEPT:
            files=d.get_files()
            for i in range(files.get_n_items()):
                path=files.get_item(i).get_path()
                if path:result.append(path)
        loop.quit()
    dialog.connect('response',respond)
    dialog.connect('close-request',lambda *_:loop.quit() or False)
    dialog.present()
loop.run()
print(json.dumps(result,ensure_ascii=False),flush=True)
