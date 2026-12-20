"""Run in separate processes to avoid loading GTK 3 and GTK 4 together."""
import sys,gi
if 'labwc' in sys.argv:
    gi.require_version('Gtk','3.0')
    gi.require_version('Libxfce4windowing','0.0')
    from gi.repository import Libxfce4windowing as Xfw
    for name in ('set_maximized','set_minimized','get_class_ids','activate'):
        assert hasattr(Xfw.Window,name),name
else:
    from ctypes import CDLL
    CDLL('libgtk4-layer-shell.so')
    import cairo,PIL,requests,google_auth_oauthlib
    for lib,v in [('Gtk','4.0'),('WebKit','6.0'),('Gtk4LayerShell','1.0')]:
        gi.require_version(lib,v)
    from gi.repository import Gtk, Gtk4LayerShell as Layer, WebKit
    assert hasattr(Layer.KeyboardMode,'ON_DEMAND')
    assert hasattr(WebKit.NetworkSession,'new_ephemeral')
    assert WebKit.WebView.find_property('network-session') is not None
