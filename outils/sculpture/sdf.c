#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <omp.h>
typedef float f;
static inline int cl(int v,int a,int b){return v<a?a:v>b?b:v;}
/* point le plus proche sur un triangle, en barycentriques */
static void proche(const double*p,const double*a,const double*b,const double*c,double*u,double*v,double*w){
 double ab[3],ac[3],ap[3];for(int i=0;i<3;i++){ab[i]=b[i]-a[i];ac[i]=c[i]-a[i];ap[i]=p[i]-a[i];}
#define DOT(x,y) (x[0]*y[0]+x[1]*y[1]+x[2]*y[2])
 double d1=DOT(ab,ap),d2=DOT(ac,ap);if(d1<=0&&d2<=0){*u=1;*v=0;*w=0;return;}
 double bp[3];for(int i=0;i<3;i++)bp[i]=p[i]-b[i];double d3=DOT(ab,bp),d4=DOT(ac,bp);if(d3>=0&&d4<=d3){*u=0;*v=1;*w=0;return;}
 double vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){double t=d1/(d1-d3);*u=1-t;*v=t;*w=0;return;}
 double cp[3];for(int i=0;i<3;i++)cp[i]=p[i]-c[i];double d5=DOT(ab,cp),d6=DOT(ac,cp);if(d6>=0&&d5<=d6){*u=0;*v=0;*w=1;return;}
 double vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){double t=d2/(d2-d6);*u=1-t;*v=0;*w=t;return;}
 double va=d3*d6-d5*d4;if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){double t=(d4-d3)/((d4-d3)+(d5-d6));*u=0;*v=1-t;*w=t;return;}
 double q=1/(va+vb+vc);*v=vb*q;*w=vc*q;*u=1-*v-*w;}
/* distance signée à un maillage, dans une bande ; le reste est rempli par colonnes */
void maillage(const f*V,const f*N,const int*F,int nf,const double*lo,double h,int nx,int ny,int nz,double band,f*D){
 long T=(long)nx*ny*nz;f*S=malloc(T*sizeof(f));for(long i=0;i<T;i++)S[i]=1e9;
 #pragma omp parallel for schedule(dynamic,2)
 for(int ix=0;ix<nx;ix++){double px=lo[0]+ix*h;for(int t=0;t<nf;t++){double a[3],b[3],c[3];const int*q=F+3*t;for(int i=0;i<3;i++){a[i]=V[3*q[0]+i];b[i]=V[3*q[1]+i];c[i]=V[3*q[2]+i];}
  double mx=fmin(a[0],fmin(b[0],c[0])),Mx=fmax(a[0],fmax(b[0],c[0]));if(px<mx-band||px>Mx+band)continue;
  int y0=cl((int)((fmin(a[1],fmin(b[1],c[1]))-band-lo[1])/h),0,ny-1),y1=cl((int)((fmax(a[1],fmax(b[1],c[1]))+band-lo[1])/h)+1,0,ny-1),z0=cl((int)((fmin(a[2],fmin(b[2],c[2]))-band-lo[2])/h),0,nz-1),z1=cl((int)((fmax(a[2],fmax(b[2],c[2]))+band-lo[2])/h)+1,0,nz-1);
  for(int iy=y0;iy<=y1;iy++)for(int iz=z0;iz<=z1;iz++){double p[3]={px,lo[1]+iy*h,lo[2]+iz*h},u,v,w;proche(p,a,b,c,&u,&v,&w);double e[3],d=0;for(int i=0;i<3;i++){e[i]=p[i]-(u*a[i]+v*b[i]+w*c[i]);d+=e[i]*e[i];}d=sqrt(d);if(d>band)continue;f*o=S+((long)ix*ny+iy)*nz+iz;if(d<fabsf(*o)-1e-7)*o=d;}}}
 /* dedans ou dehors : on compte les traversées, sur trois axes, et on vote */
 signed char*vote=calloc(T,1);int n3[3]={nx,ny,nz};long st[3]={(long)ny*nz,nz,1};
 #pragma omp parallel for schedule(static,1)
 for(int ax=0;ax<3;ax++){int a1=(ax+1)%3,a2=(ax+2)%3;short*W=calloc(T,2);for(int t=0;t<nf;t++){double p[3][2],q[3];for(int i=0;i<3;i++){const f*v=V+3*F[3*t+i];p[i][0]=(v[a1]-lo[a1])/h;p[i][1]=(v[a2]-lo[a2])/h;q[i]=(v[ax]-lo[ax])/h;}
   double ar=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[2][0]-p[0][0])*(p[1][1]-p[0][1]);if(fabs(ar)<1e-14)continue;int s=ar>0?1:-1;
   int u0=cl((int)ceil(fmin(p[0][0],fmin(p[1][0],p[2][0]))-1),0,n3[a1]-1),u1=cl((int)floor(fmax(p[0][0],fmax(p[1][0],p[2][0]))+1),0,n3[a1]-1),v0=cl((int)ceil(fmin(p[0][1],fmin(p[1][1],p[2][1]))-1),0,n3[a2]-1),v1=cl((int)floor(fmax(p[0][1],fmax(p[1][1],p[2][1]))+1),0,n3[a2]-1);
   for(int u=u0;u<=u1;u++)for(int v=v0;v<=v1;v++){double x=u+.00137,y=v+.00211,w0=((p[1][0]-x)*(p[2][1]-y)-(p[2][0]-x)*(p[1][1]-y))/ar,w1=((p[2][0]-x)*(p[0][1]-y)-(p[0][0]-x)*(p[2][1]-y))/ar,w2=1-w0-w1;if(w0<0||w1<0||w2<0)continue;int k=(int)ceil(w0*q[0]+w1*q[1]+w2*q[2]);if(k<0)k=0;if(k<n3[ax])W[u*st[a1]+v*st[a2]+k*st[ax]]+=s;}}
  for(int u=0;u<n3[a1];u++)for(int v=0;v<n3[a2];v++){int g=0;long o=u*st[a1]+v*st[a2];for(int k=0;k<n3[ax];k++){g+=W[o+k*st[ax]];if(g){
   #pragma omp atomic
   vote[o+k*st[ax]]++;}}}free(W);}
 #pragma omp parallel for
 for(long i=0;i<T;i++){f e=fabsf(S[i]);if(e>band)e=band;D[i]=vote[i]>=2?-e:e;}free(vote);free(S);}
static inline f unir(f e,f d,f k,int op){if(op>0){f t=.5f+.5f*(e-d)/k;t=t<0?0:t>1?1:t;return e*(1-t)+d*t-k*t*(1-t);}f t=.5f-.5f*(e+d)/k;t=t<0?0:t>1?1:t;return e*(1-t)-d*t+k*t*(1-t);}
void fusion(f*D,const f*S,long n,f k,int op){
 #pragma omp parallel for
 for(long i=0;i<n;i++)D[i]=unir(D[i],S[i],k,op);}
void capsule(f*D,const double*lo,double h,int nx,int ny,int nz,const double*a,const double*b,double r0,double r1,double k,int op){double m=fmax(r0,r1)+k*1.2+h*2;int q[6],N[3]={nx,ny,nz};for(int i=0;i<3;i++){q[i]=cl((int)((fmin(a[i],b[i])-m-lo[i])/h),0,N[i]-1);q[3+i]=cl((int)((fmax(a[i],b[i])+m-lo[i])/h)+1,0,N[i]-1);}double v[3],L=0;for(int i=0;i<3;i++){v[i]=b[i]-a[i];L+=v[i]*v[i];}if(L<1e-12)L=1e-12;
 #pragma omp parallel for if((q[3]-q[0])*(q[4]-q[1])>400)
 for(int x=q[0];x<=q[3];x++)for(int y=q[1];y<=q[4];y++){f*o=D+((long)x*ny+y)*nz;double X=lo[0]+x*h-a[0],Y=lo[1]+y*h-a[1];for(int z=q[2];z<=q[5];z++){double Z=lo[2]+z*h-a[2],t=(X*v[0]+Y*v[1]+Z*v[2])/L;t=t<0?0:t>1?1:t;double e=X-t*v[0],g=Y-t*v[1],i=Z-t*v[2];o[z]=unir(o[z],sqrt(e*e+g*g+i*i)-(r0+(r1-r0)*t),k,op);}}}
/* ellipsoïde orienté : R lignes = axes */
void ellipse(f*D,const double*lo,double h,int nx,int ny,int nz,const double*c,const double*s,const double*R,double k,int op){double M=fmax(s[0],fmax(s[1],s[2]))+k*1.2+h*2,m=fmin(s[0],fmin(s[1],s[2]));int q[6],N[3]={nx,ny,nz};for(int i=0;i<3;i++){q[i]=cl((int)((c[i]-M-lo[i])/h),0,N[i]-1);q[3+i]=cl((int)((c[i]+M-lo[i])/h)+1,0,N[i]-1);}
 #pragma omp parallel for if((q[3]-q[0])*(q[4]-q[1])>400)
 for(int x=q[0];x<=q[3];x++)for(int y=q[1];y<=q[4];y++){f*o=D+((long)x*ny+y)*nz;double X=lo[0]+x*h-c[0],Y=lo[1]+y*h-c[1];for(int z=q[2];z<=q[5];z++){double Z=lo[2]+z*h-c[2],a=0,b=0;for(int i=0;i<3;i++){double g=(R[3*i]*X+R[3*i+1]*Y+R[3*i+2]*Z)/s[i];a+=g*g;g/=s[i];b+=g*g;}a=sqrt(a);b=sqrt(b);double d=b<1e-9?-m:a*(a-1)/b;o[z]=unir(o[z],d,k,op);}}}
static f hz(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u*3u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffffff)/16777215.f;}
f br(double x,double y,double z){int i=floor(x),j=floor(y),k=floor(z);f a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);f r=0;for(int q=0;q<8;q++)r+=hz(i+(q&1),j+((q>>1)&1),k+(q>>2))*((q&1)?a:1-a)*(((q>>1)&1)?b:1-b)*((q>>2)?c:1-c);return r;}
void bruiter(f*D,const double*lo,double h,int nx,int ny,int nz,double amp,const double*fr){
 #pragma omp parallel for
 for(int x=0;x<nx;x++)for(int y=0;y<ny;y++){f*o=D+((long)x*ny+y)*nz;for(int z=0;z<nz;z++)if(fabsf(o[z])<.03f)o[z]+=amp*(br((lo[0]+x*h)*fr[0]+50,(lo[1]+y*h)*fr[1]+50,(lo[2]+z*h)*fr[2]+50)-.5);}}
void bruits(const double*P,long n,const double*fr,f*o){
 #pragma omp parallel for
 for(long i=0;i<n;i++)o[i]=br(P[3*i]*fr[0]+50,P[3*i+1]*fr[1]+50,P[3*i+2]*fr[2]+50);}
