// UIDE wallpaper renderer. C++17, no external libraries.
// g++ -O3 -std=c++17 wallpapers.cpp -o walls
// ./walls Flow 7680 | convert ppm:- -resize 3840x2160 -sampling-factor 4:4:4 -quality 96 web/Flow.jpg
// Scene names: Flow, Aurora, Ember. Coordinates are transformed before perspective projection.
#include <cmath>
#include <algorithm>
#include <vector>
#include <string>
#include <cstdio>
#include <cstdlib>
using namespace std;
using F=float;
constexpr F PI=3.14159265;
int W=1920,H=1080;F S=1;
F sat(F x){return min(1.f,max(0.f,x));}
F sm(F x){x=sat(x);return x*x*(3-2*x);}
F mix(F a,F b,F t){return a+(b-a)*t;}
F rnd(int i){unsigned n=i*2654435761u;n=(n^(n>>15))*2246822519u;return (n>>8)/16777216.f;}
struct V{F x=0,y=0,z=0;
V operator+(V a)const{return{x+a.x,y+a.y,z+a.z};}
V operator-(V a)const{return{x-a.x,y-a.y,z-a.z};}
V operator*(F a)const{return{x*a,y*a,z*a};}
V rot(F a,F b,F c=0)const{
 F X=x*cos(a)+z*sin(a),Z=z*cos(a)-x*sin(a),Y=y*cos(b)-Z*sin(b);
 return {X*cos(c)-Y*sin(c),Y*cos(c)+X*sin(c),y*sin(b)+Z*cos(b)};}
F dot(V a){return x*a.x+y*a.y+z*a.z;}
V cross(V a){return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
V unit(){return *this*(1/sqrtf(dot(*this)+1e-12f));}
V proj(){F k=2100/(2100-z);return {(960+x*k)*S,(540+y*k)*S,z};}
};
V mix(V a,V b,F k){return a+(b-a)*k;}
using U=unsigned char;
struct C{U r,g,b,a;V rgb(){return {F(r),F(g),F(b)};}};
C rgb(V v){return {U(clamp(v.x,0.f,255.f)),U(clamp(v.y,0.f,255.f)),U(clamp(v.z,0.f,255.f)),255};}

C *buf;
vector<F> depth;
struct P{V p,c;};
void tri(P a,P b,P c){
 V A=a.p,B=b.p,C=c.p;
 F d=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);
 if(abs(d)<.0001)return;
 V u=(b.c-a.c)*((C.y-A.y)/d)-(c.c-a.c)*((B.y-A.y)/d),
 v=(c.c-a.c)*((B.x-A.x)/d)-(b.c-a.c)*((C.x-A.x)/d);
 F zx=((B.z-A.z)*(C.y-A.y)-(C.z-A.z)*(B.y-A.y))/d,zy=((C.z-A.z)*(B.x-A.x)-(B.z-A.z)*(C.x-A.x))/d;
 for(int y=max(0,(int)min({A.y,B.y,C.y}));y<min(H,(int)max({A.y,B.y,C.y})+1);y++){
 F l=W,r=0,Y=y+.5;
 auto edge=[&](V m,V n){if((m.y>Y)==(n.y>Y))return;F x=m.x+(n.x-m.x)*(Y-m.y)/(n.y-m.y);l=min(l,x);r=max(r,x);};
 edge(A,B);edge(B,C);edge(C,A);
 for(int x=max(0,int(l+.5));x<min(W,int(r+.5));x++){
 F dx=x+.5-A.x,dy=Y-A.y,z=A.z+zx*dx+zy*dy;
 int i=y*W+x;if(z<depth[i])continue;
 depth[i]=z;buf[i]=rgb(a.c+u*dx+v*dy);
 }}}
void quad(P a,P b,P c,P d){tri(a,b,c);tri(a,c,d);}
template<class Fn>void grid(int m,int n,Fn fn){
 vector<P> row(n+1);
 for(int i=0;i<=m;i++){
 P prev{},old{};
 for(int j=0;j<=n;j++){
 P p=fn(float(i)/m,float(j)/n);
 if(i&&j)quad(old,row[j],p,prev);
 old=row[j];row[j]=prev=p;
 }}}
F sq(F x){return x*x;}
F gauss(F x){return expf(-x*x);}
F fb(F x,F y){
 F p=0,amp=1;
 for(int k=0;k<8;k++){
 int i=floor(x),j=floor(y);
 auto noise=[&](int a,int b){return rnd(a+b*997+5413);};
 F a=sm(x-i),b=sm(y-j);
 p+=(mix(mix(noise(i,j),noise(i+1,j),a),mix(noise(i,j+1),noise(i+1,j+1),a),b)-.5f)*amp;
 F t=x*1.72-y*1.04;x=t+23;y=y*1.73+(t+y*1.04)*.61+82; amp*=.54;
 }
 return p;
}
void backdrop(int mode){
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
 F u=F(x)/W,v=F(y)/H;
 V c;
 if(mode==0)c=mix({164,201,245},{239,249,255},sat(1.13-.74*sq(u-.33)-1.5*sq(v-.24)));
 else c=mix({34,4,36},{153,38,77},sat(.72+.56*u-.78*v));
 buf[y*W+x]=rgb(c);
 }}
void flow(){
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
 F u=F(x)/W,v=F(y)/H;
 buf[y*W+x]=rgb(mix({157,206,251},{249,253,255},gauss((u-.51)*3.9)*gauss((v-.36)*2.6)+.085f));}
 // Five nested shells. Twist the radial profile, curl the rim and light the two faces.
 for(int i=0;i<5;i++){
 F j=i*1.63f;
 auto surf=[&](F u,F v){
 F w=u*PI*2;
 F a=w+1.95*v-.36*v*v+.179*sin(w*7+j-1.7+.61*v)+.062*cos(w*13+1.6*j+v*1.7);
 F h=sin(w*7+j)+.50*cos(w*13+1.6*j+v*1.7);
 F r=(12+v*(830-104*i))*(1+.112*h+.082*sin(w*3+j)+.031*cos(w*21-5*v+j));
 F z=-100+114*i-366*(1-v)+v*(141*h+75*sin(w*5+v*4+j*.7));
 return V{r*cos(a)*1.005f,r*sin(a),z}.rot(.038,-0.27,.45)+V{-30,485,-136};
 };
 grid(2640,270,[&](F u,F v){
 V p=surf(u,v);
 V n=(surf(u+.0001,v)-p).cross(surf(u,v+.0001)-p).unit();
 if(n.z<0)n=n*-1;
 F l=sat(n.dot({-.54,-.74,.4}));
 F f=sin(u*2*PI*29+v*6+j)+.48*cos(u*2*PI*47+v*11-j);
 F q=sm(.1+.56*v+.022*f-.00039*p.y+.414*l+.21*n.x+.06*sin(u*PI*18+j)-.044*i);
 V c=mix({0,6,78},{0,66,231},sm(q*1.92));
 c=mix(c,{63,172,255},sm((q-.38)*1.74));
 c=mix(c,{173,227,255},sm((q-.78)*4.3));
 F edge=1-v;
 c=c+V{35,51,59}*(gauss((n.x+.49)*7)*.4+gauss((n.y+.6)*8)*.32);
 c=c+V{35,51,59}*(gauss((n.x+n.y*.64+.52)*12)*.42+gauss((n.y-.6)*12)*.19);
 c=c+V{38,121,99}*(.87*powf(1-n.z,3)+.29*exp(-edge*14)+.46*exp(-edge*54)+.71*exp(-edge*393));
 return P{p.proj(),c};});
 }}
void ember(){
 backdrop(2);
 // A toroidal spiral of polished, bevelled bands.
 for(int i=0;i<24;i++){
 F s=i/23.f;
 auto surface=[&](F u,F v){
 F a=u*2*PI+.08*s,theta=v*2*PI;
 F r=298+890*s+31*cos(theta);
 F z=112*sin(2*a-3.1*s)+63*cos(a*3+2*s)+43*sin(theta);
 V p=V{r*cos(a),r*sin(a),z}.rot(-.34,.77,1.05);
 return p+V{-248,102,-80};};
 grid(744,100,[&](F u,F v){
 V p=surface(u,v);
 V n=(surface(u+.0002,v)-p).cross(surface(u,v+.0003)-p).unit();
 F l=sat(.48+.52*n.dot({.45,-.66,.58}));
 F h=sat(.46+.49*cos(2*PI*u+1.49*s+1.3));
 F top=sm(.5+.5*sin(v*2*PI));
 F gold=sm(.83*h+.16*s-.28*l);
 V c=mix({47,3,44},{253,50,24},sat(.64*top+.66*h-.28));
 c=mix(c,{255,176,77},sat(.84*gold+.46*l-.16));
 c=c*(.48+.38*top+.23*l)+V{38,73,81}*(gauss((n.z-.86)*12)*(.24+.72*h)+gauss((n.x-.31)*17)*.37);
 c=c+V{93,94,105}*gauss((v-.245)*62)*(.23+.74*h);
 return P{p.proj(),c};});
 }}
void aurora(){
 // Aurora curtains above a triangulated alpine valley with a rippled reflection.
 for(int i=0;i<W;i++){
 F u=F(i)/W,streak=.96+.24*fb(u*278,61)+.05*fb(u*1170,101);
 for(int j=0;j<H;j++){
 F v=F(j)/H;
 V c=mix({2,5,31},{12,97,145},sm(v*1.38));
 c=c+V{46,8,90}*gauss((u-.92)*3)*gauss((v-.43)*5);
 for(int k=0;k<3;k++){
 F x=u+v*.046;
 F y=.22+.072*k+.09*sin(x*6.2+1.4*k-1.6)+.026*cos(x*17+k*2.7)+.035*sin(x*10.4-3.1*k);
 F f=sat((y-v)*24);
 F a=expf(-abs(v-y)*(v>y?68:9))*(.62+.38*cos(x*9+2*k));
 c=c+mix({35,239,178},{33,87,176},f)*(a*streak*.67);
 }
 buf[j*W+i]=rgb(c);
 }}
 for(int k=1;k<5100;k++){
 F x=rnd(k)*W,y=rnd(k+427)*H*.59,r=S*(.26+1.28*powf(rnd(k*4+7),6));
 for(int j=max(0,int(y-r*2));j<min(H,int(y+r*2+1));j++)for(int i=max(0,int(x-r*2));i<min(W,int(x+r*2+1));i++){
 auto &c=buf[j*W+i];c=rgb(c.rgb()+V{148,201,255}*(expf(-(sq(i-x)+sq(j-y))/sq(r))*(1-y/H)));}
 }
 for(int level=0;level<4;level++){
 auto terrain=[&](F u,F v){
 F x=(u-.5)*3130;
 F y=.64*abs(x-80)/1100+.4*gauss((x+420)/276)+.32*gauss((x-667)/325);
 F rough=fb(u*19,level*7.41+v*1.52);
 F h=(180+174*y+116*rough+62*fb(u*4.2,level*7.41+v*1.71)-level*51)*sin(PI*v);
 return V{x,223-h,-924+level*477+v*442};
 };
 grid(1800,129,[&](F u,F v){
 V p=terrain(u,v),n=(terrain(u+.0003,v)-p).cross(terrain(u,v+.001)-p).unit();
 F l=sat(n.dot({.63,-.69,.36}));
 F snow=sm((-p.y+52+fb(u*78,v*21)*48)*.018);
 V c=mix({7,46,87},{1,6,25},level/3.f)+V{22,54,67}*(l*.46)+V{60,99,148}*snow*(.18+.82*l);
 return P{p.proj(),c};});
 }
 int water=int(H*.666);
 for(int y=water;y<H;y++)for(int x=0;x<W;x++){
 F z=F(y-water)/(H-water);
 F noise=fb(x*.045/S,y*.87/S);
 int j=clamp(int(water-1-(y-water)*1.59+(1+z*19)*S*noise),0,water-1);
 buf[y*W+x]=rgb(buf[j*W+x].rgb()*(.71-.28*z)+V{3,15,34}*(.51+.21*noise));
 }
}
int main(int argc,char**argv){
 if(argc!=3)return 1;
 W=atoi(argv[2]);if(W<320||W>8192||W%16)return 1;
 S=W/1920.f;H=W*9/16;
 vector<C> pixels(W*H);buf=pixels.data();depth.assign(W*H,-1e6f);
 string scene=argv[1];
 if(scene=="Flow")flow();else if(scene=="Ember")ember();else if(scene=="Aurora")aurora();else return 1;
 printf("P6\n%d %d\n255\n",W,H);
 vector<unsigned char> row(3*W);
 for(int y=0;y<H;y++){
 for(int x=0;x<W;x++){auto c=buf[y*W+x];row[x*3]=c.r;row[x*3+1]=c.g;row[x*3+2]=c.b;}
 fwrite(row.data(),1,row.size(),stdout);}
}
