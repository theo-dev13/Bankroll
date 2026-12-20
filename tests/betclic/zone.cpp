#include <iostream>
extern "C" {
void* pixRead(const char*); void pixDestroy(void**);
void* TessBaseAPICreate();int TessBaseAPIInit3(void*,const char*,const char*);void TessBaseAPISetPageSegMode(void*,int);
void TessBaseAPISetImage2(void*,void*);void TessBaseAPISetRectangle(void*,int,int,int,int);char* TessBaseAPIGetUTF8Text(void*);void TessDeleteText(char*); void TessBaseAPIDelete(void*);
bool TessBaseAPISetVariable(void*,const char*,const char*);
}
int main(int argc,char** argv){
 auto p=pixRead(argv[1]);auto t=TessBaseAPICreate();if(!p||TessBaseAPIInit3(t,nullptr,"eng"))return 1;
 TessBaseAPISetPageSegMode(t,7);TessBaseAPISetVariable(t,"tessedit_char_whitelist","0123456789,.");TessBaseAPISetImage2(t,p);
 int x,y,w,h;while(std::cin>>x>>y>>w>>h){TessBaseAPISetRectangle(t,x,y,w,h);auto s=TessBaseAPIGetUTF8Text(t);if(s){std::cout<<s;TessDeleteText(s);}}
 pixDestroy(&p);TessBaseAPIDelete(t);
}
