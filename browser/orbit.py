#!/usr/bin/python3
"""UIOS Orbit. Standalone GTK4 browser, no desktop IPC or shell script handlers."""
import os,sys
from pathlib import Path
import gi
gi.require_version('Gtk','4.0')
gi.require_version('Gdk','4.0')
gi.require_version('WebKit','6.0')
from gi.repository import Gtk, Gdk, Gio, GLib, WebKit, Pango
from orbit_data import address, web_url, download_path, Library

ROOT=Path(__file__).resolve().parent
PROFILE=Path(GLib.get_user_data_dir())/'uide-orbit'
CACHE=Path(GLib.get_user_cache_dir())/'uide-orbit'

def box(vertical=False,space=6):
    return Gtk.Box(orientation=Gtk.Orientation.VERTICAL if vertical else Gtk.Orientation.HORIZONTAL,spacing=space)

def button(label,tip,fn):
    icons={'←':'go-previous','→':'go-next','↻':'view-refresh','⌂':'go-home','☆':'non-starred','+':'list-add','×':'window-close','↑':'go-up','↓':'go-down'}
    w=Gtk.Button(tooltip_text=tip)
    if label in icons and not tip.startswith(('http','https')):w.set_icon_name(icons[label]+'-symbolic')
    else:w.set_label(label)
    w.connect('clicked',lambda *_:fn())
    w.add_css_class('flat')
    return w

class Window(Gtk.ApplicationWindow):
    def __init__(self,app,urls,private):
        super().__init__(application=app,title='UIOS Orbit',default_width=1160,default_height=765)
        self.private=private
        self.db=Library(':memory:' if private else PROFILE/'pages.sqlite')
        if not private:(PROFILE/'sites').mkdir(parents=True,exist_ok=True)
        self.net=WebKit.NetworkSession.new_ephemeral() if private else WebKit.NetworkSession.new(str(PROFILE/'sites'),str(CACHE))
        self.net.connect('download-started',self.download)
        self.pages={}
        self.transfers={}
        self.current=None
        top=Gtk.HeaderBar()
        self.set_titlebar(top)
        top.pack_start(Gtk.Image.new_from_file(str(ROOT.parent/'web/icons/Browser.svg')))
        self.tabs=box(False,3)
        scroll=Gtk.ScrolledWindow(hexpand=True)
        scroll.set_policy(Gtk.PolicyType.AUTOMATIC,Gtk.PolicyType.NEVER)
        scroll.set_child(self.tabs)
        self.tabscroll=scroll
        scroll.set_min_content_width(150)
        root=box(True,0)
        self.set_child(root)
        root.append(scroll)
        scroll.set_min_content_height(44)
        top.set_title_widget(Gtk.Label(label='UIOS Orbit'))
        top.pack_end(button('+','New tab · Ctrl+T',self.tab))
        if private:top.pack_start(Gtk.Label(label='Private'))
        nav=box()
        nav.add_css_class('nav')
        root.append(nav)
        self.back=button('←','Back · Alt+Left',lambda:self.current.go_back())
        self.forward=button('→','Forward · Alt+Right',lambda:self.current.go_forward())
        self.reload=button('↻','Reload or stop',self.refresh)
        self.entry=Gtk.Entry(placeholder_text='Search or enter an address',hexpand=True)
        self.entry.set_icon_from_icon_name(Gtk.EntryIconPosition.PRIMARY,'edit-find-symbolic')
        self.entry.connect('activate',lambda w:self.go(w.get_text()))
        self.star=button('☆','Bookmark · Ctrl+D',self.bookmark)
        for w in [self.back,self.forward,self.reload,button('⌂','New start page',self.tab),self.entry,self.star]:nav.append(w)
        menu=Gtk.MenuButton(icon_name='open-menu-symbolic',tooltip_text='Orbit menu')
        nav.append(menu)
        pop=Gtk.Popover()
        menu.set_popover(pop)
        actions=box(True)
        pop.set_child(actions)
        def select(fn):
            pop.popdown()
            fn()
        for title,fn in [('New tab    Ctrl+T',self.tab),('New private window',lambda:Window(app,[],True)),
                ('Bookmarks',lambda:self.tab(stars=True)),('History    Ctrl+H',lambda:self.tab(stars=False)),
                ('Find in page    Ctrl+F',self.find),('Zoom in',lambda:self.zoom(.1)),('Zoom out',lambda:self.zoom(-.1)),
                ('Reset zoom',lambda:self.zoom(0)),('Downloads folder',self.open_downloads)]:
            actions.append(button(title,title,lambda f=fn:select(f)))
        self.progress=Gtk.ProgressBar(visible=False)
        root.append(self.progress)
        self.search=box()
        self.search.set_visible(False)
        self.query=Gtk.Entry(placeholder_text='Find on page',hexpand=True)
        self.query.connect('activate',lambda *_:self.find_next())
        for w in [self.query,button('Find','Search',self.find_next),
                  button('↑','Previous',lambda:self.current.get_find_controller().search_previous()),
                  button('↓','Next',lambda:self.current.get_find_controller().search_next()),
                  button('×','Close',self.finish_find)]:self.search.append(w)
        root.append(self.search)
        self.stack=Gtk.Stack(vexpand=True)
        root.append(self.stack)
        self.status=Gtk.Label(xalign=0,visible=False,ellipsize=Pango.EllipsizeMode.END)
        root.append(self.status)
        self.downloads=box(True,1)
        root.append(self.downloads)
        keys=Gtk.EventControllerKey()
        keys.set_propagation_phase(Gtk.PropagationPhase.CAPTURE)
        keys.connect('key-pressed',self.key)
        self.add_controller(keys)
        self.connect('close-request',self.on_close)
        for url in urls or ['']:self.tab(url)
        self.present()

    def info(self,msg):
        self.status.set_text(msg)
        self.status.set_visible(bool(msg))

    def tab(self,url='',stars=None,related=None):
        view=WebKit.WebView(related_view=related) if related is not None else WebKit.WebView(network_session=self.net)
        page=Gtk.Stack()
        page.add_child(view)
        home=Gtk.ScrolledWindow()
        page.add_child(home)
        self.stack.add_child(page)
        row=box(False,0)
        title=button('New tab','New tab',lambda:self.select(view))
        title.get_child().set_ellipsize(Pango.EllipsizeMode.END)
        title.set_size_request(116,-1)
        title.get_child().set_max_width_chars(16)
        row.append(title)
        row.append(button('×','Close tab · Ctrl+W',lambda:self.close_tab(view)))
        self.tabs.append(row)
        self.pages[view]=(page,row,title,home,stars)
        self.home(view)
        page.set_visible_child(home if not url and related is None else view)
        for prop in ['title','uri','is-loading','estimated-load-progress']:
            view.connect('notify::'+prop,lambda v,*_:self.update(v))
        view.connect('load-changed',self.loaded)
        view.connect('load-failed',self.failed)
        view.connect('decide-policy',self.policy)
        view.connect('create',self.popup)
        view.connect('close',lambda v:self.close_tab(v))
        view.connect('permission-request',self.permission)
        self.select(view)
        if url:self.go(url)
        return view

    def home(self,v):
        page,row,title,home,stars=self.pages[v]
        panel=box(True,12)
        panel.set_halign(Gtk.Align.CENTER)
        panel.set_valign(Gtk.Align.CENTER)
        panel.set_margin_top(32)
        panel.set_margin_bottom(32)
        panel.set_size_request(350,-1)
        home.set_child(panel)
        home.add_css_class('start')
        logo=Gtk.Image.new_from_file(str(ROOT.parent/'web/icons/Browser.svg'))
        logo.set_pixel_size(78)
        panel.append(logo)
        heading=('Private Orbit' if self.private else 'Orbit') if stars is None else ('Bookmarks' if stars else 'History')
        label=Gtk.Label(label=heading)
        label.add_css_class('headline')
        panel.append(label)
        title.set_label(heading)
        if stars is None:
            field=Gtk.Entry(placeholder_text='Search DuckDuckGo or enter a URL',width_chars=42)
            field.connect('activate',lambda w:self.go(w.get_text()))
            panel.append(field)
            if self.private:panel.append(Gtk.Label(label='Browsing data stays in this window. Downloads remain on disk.'))
            else:
                links=box()
                links.set_halign(Gtk.Align.CENTER)
                for name,uri in [('UIOS','https://github.com/enti-i/uios'),('Arch Linux','https://archlinux.org/'),('Wikipedia','https://www.wikipedia.org/')]:
                    links.append(button(name,uri,lambda u=uri:self.go(u)))
                panel.append(links)
        items=self.db.items(stars is not False)
        if stars is False and items:panel.append(button('Clear history','Keep bookmarks',self.clear))
        if not items and stars is not None:panel.append(Gtk.Label(label='Nothing here yet'))
        for uri,name in (items[:6] if stars is None else items):
            link=button(name[:65],uri,lambda u=uri:self.go(u))
            link.get_child().set_max_width_chars(44)
            link.get_child().set_ellipsize(Pango.EllipsizeMode.END)
            panel.append(link)

    def clear(self):
        self.db.clear()
        for v,(page,_,_,home,_) in self.pages.items():
            if page.get_visible_child()==home:self.home(v)

    def select(self,v):
        self.finish_find()
        self.info('')
        self.current=v
        for other,(_,r,*_) in self.pages.items():
            (r.add_css_class if other==v else r.remove_css_class)('selected')
        page,row,title,home,_=self.pages[v]
        self.stack.set_visible_child(page)
        self.entry.set_text(v.get_uri() or '')
        self.update(v,True)
        if page.get_visible_child()==home:self.focus_address()
        else:v.grab_focus()
        def reveal():
            if self.current==v and v in self.pages:
                a=self.tabscroll.get_hadjustment()
                a.clamp_page(row.get_allocation().x,row.get_allocation().x+row.get_width())
            return False
        GLib.idle_add(reveal)

    def focus_address(self):
        self.entry.grab_focus()
        self.entry.select_region(0,-1)

    def go(self,s):
        try:url=address(s)
        except ValueError as exc:
            self.info(str(exc))
            return
        if not url:return
        v=self.current
        self.info('')
        self.pages[v][0].set_visible_child(v)
        self.entry.set_text(url)
        v.grab_focus()
        v.load_uri(url)

    def close_tab(self,v):
        if v not in self.pages:return
        if len(self.pages)==1:
            self.close()
            return
        i=list(self.pages).index(v)
        page,row,*_=self.pages.pop(v)
        v.stop_loading()
        self.stack.remove(page)
        self.tabs.remove(row)
        if v==self.current:self.select(list(self.pages)[min(i,len(self.pages)-1)])

    def update(self,v,force=False):
        if v not in self.pages:return
        page,row,title,home,_=self.pages[v]
        uri=v.get_uri() or ''
        if page.get_visible_child()==v:
            name=v.get_title() or uri or 'Loading…'
            title.set_label(name[:120])
            title.set_tooltip_text(name[:200])
        if v!=self.current:return
        self.entry.set_icon_from_icon_name(Gtk.EntryIconPosition.PRIMARY,'web-browser-symbolic' if uri else 'edit-find-symbolic')
        self.set_title(title.get_label()+' — UIOS Orbit')
        self.back.set_sensitive(v.can_go_back())
        self.forward.set_sensitive(v.can_go_forward())
        self.reload.set_icon_name('process-stop-symbolic' if v.is_loading() else 'view-refresh-symbolic')
        self.progress.set_visible(v.is_loading())
        self.progress.set_fraction(v.get_estimated_load_progress())
        focus=self.get_focus()
        if force or focus is None or (focus!=self.entry and not focus.is_ancestor(self.entry)):
            self.entry.set_text(uri)
        self.star.set_sensitive(web_url(uri))
        self.star.set_icon_name('starred-symbolic' if self.db.starred(uri) else 'non-starred-symbolic')

    def loaded(self,v,event):
        if v not in self.pages:return
        if event==WebKit.LoadEvent.FINISHED and not self.private:self.db.visit(v.get_uri(),v.get_title())
        self.update(v,event==WebKit.LoadEvent.COMMITTED)

    def failed(self,v,event,uri,error):
        if v==self.current and error.code!=int(WebKit.NetworkError.CANCELLED):
            self.info(error.message)
        return False

    def permission(self,v,request):
        request.deny()
        if v==self.current:self.info('Site permission blocked')
        return True

    def policy(self,v,decision,kind):
        if kind in (WebKit.PolicyDecisionType.NAVIGATION_ACTION,WebKit.PolicyDecisionType.NEW_WINDOW_ACTION):
            uri=decision.get_navigation_action().get_request().get_uri()
            if uri!='about:blank' and not web_url(uri) and not uri.startswith('blob:'):
                decision.ignore()
                return True
        elif kind==WebKit.PolicyDecisionType.RESPONSE and not decision.is_mime_type_supported():
            decision.download()
            return True
        return False

    def popup(self,v,action):
        if action.is_user_gesture():return self.tab(related=v)
        return None

    def bookmark(self):
        v=self.current
        self.db.toggle(v.get_uri(),v.get_title())
        self.update(v)
        for t,(page,_,_,home,_) in self.pages.items():
            if page.get_visible_child()==home:self.home(t)

    def refresh(self):
        if self.current.is_loading():self.current.stop_loading()
        elif self.current.get_uri():self.current.reload()
        else:self.home(self.current)

    def find(self):
        self.search.set_visible(True)
        self.query.grab_focus()
        self.query.select_region(0,-1)

    def finish_find(self):
        if self.current:self.current.get_find_controller().search_finish()
        self.search.set_visible(False)

    def find_next(self):
        if self.query.get_text():
            self.current.get_find_controller().search(self.query.get_text(),WebKit.FindOptions.CASE_INSENSITIVE|WebKit.FindOptions.WRAP_AROUND,1000)

    def zoom(self,d):
        v=self.current
        v.set_zoom_level(max(.4,min(3,v.get_zoom_level()+d)) if d else 1)

    def key(self,controller,key,code,mods):
        ctrl=mods&Gdk.ModifierType.CONTROL_MASK
        shift=mods&Gdk.ModifierType.SHIFT_MASK
        k=Gdk.keyval_name(key) or ''
        if ctrl and k in ('Tab','ISO_Left_Tab'):
            tabs=list(self.pages)
            self.select(tabs[(tabs.index(self.current)+(-1 if shift else 1))%len(tabs)])
        elif ctrl and shift and k.lower()=='n':Window(self.get_application(),[],True)
        elif ctrl:
            fn={'t':self.tab,'w':lambda:self.close_tab(self.current),'l':self.focus_address,
                'r':self.refresh,'d':self.bookmark,'h':lambda:self.tab(stars=False),
                'f':self.find,'plus':lambda:self.zoom(.1),'equal':lambda:self.zoom(.1),
                'minus':lambda:self.zoom(-.1),'0':lambda:self.zoom(0)}.get(k.lower())
            if not fn:return False
            fn()
        elif mods&Gdk.ModifierType.ALT_MASK and k in ('Left','Right'):
            (self.current.go_back if k=='Left' else self.current.go_forward)()
        elif k=='Escape':
            self.finish_find()
            self.update(self.current,True)
            self.current.grab_focus()
        elif k=='F5':self.refresh()
        elif k=='F11':self.unfullscreen() if self.is_fullscreen() else self.fullscreen()
        else:return False
        return True

    def folder(self):
        return Path(GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_DOWNLOAD) or Path.home()/'Downloads')

    def open_downloads(self):
        self.folder().mkdir(parents=True,exist_ok=True)
        Gio.AppInfo.launch_default_for_uri(self.folder().as_uri(),None)

    def download(self,session,d):
        row=box()
        label=Gtk.Label(label='Downloading…',hexpand=True,ellipsize=Pango.EllipsizeMode.END)
        cancel=button('Cancel','Cancel download',d.cancel)
        row.append(label)
        row.append(cancel)
        self.downloads.append(row)
        self.transfers[d]=row
        def choose(obj,name):
            try:
                self.folder().mkdir(parents=True,exist_ok=True)
                dest=download_path(self.folder(),name)
                d.set_allow_overwrite(False)
                d.set_destination(str(dest))
                label.set_text(dest.name)
            except OSError:d.cancel()
            return True
        def complete(obj,error=None):
            if d not in self.transfers:return
            self.transfers.pop(d)
            self.downloads.remove(row)
            self.info(error.message if error else 'Saved to '+(d.get_destination() or 'Downloads'))
        def progress(*args):
            label.set_text(f'{d.get_estimated_progress():.0%}   {d.get_destination() or "Downloading"}')
        d.connect('decide-destination',choose)
        d.connect('notify::estimated-progress',progress)
        d.connect('failed',complete)
        d.connect('finished',complete)

    def on_close(self,*_):
        for d in list(self.transfers):d.cancel()
        return False

def main():
    os.umask(0o077)
    private='--private' in sys.argv[1:]
    urls=[s for s in sys.argv[1:] if web_url(s)]
    app=Gtk.Application(application_id='org.uios.Orbit',flags=Gio.ApplicationFlags.NON_UNIQUE)
    def activate(app):
        if not private:
            for p in (PROFILE,CACHE):p.mkdir(mode=0o700,parents=True,exist_ok=True)
        settings=Gtk.Settings.get_default()
        if os.getenv('XCURSOR_THEME')=='UIDE-Prism':
            settings.set_property('gtk-cursor-theme-name','UIDE-Prism')
            settings.set_property('gtk-cursor-theme-size',32)
        settings.set_property('gtk-decoration-layout',':minimize,maximize,close')
        css=Gtk.CssProvider()
        css.load_from_path(str(ROOT/'orbit.css'))
        Gtk.StyleContext.add_provider_for_display(Gdk.Display.get_default(),css,700)
        Window(app,urls,private)
    app.connect('activate',activate)
    return app.run([sys.argv[0]])

if __name__=='__main__':sys.exit(main())
