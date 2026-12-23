// The verified B crops are specific to product 02. Never apply these anchors to a different product.
const bowl={ax:506,ay:326,shadow:100,legacyShadow:true,ink:'#381b0c',stone:true,fade:86}
export const examples=[
 ['02','切面朝下','hand',{...bowl,stone:false,fade:0,x:640,y:554,z:1.36,title:'切面\n朝下',tx:100,ty:203,size:111,align:'left',subShift:3,gap:130,sub:'对准锥尖',small:53,offset:83}],
 ['02','锥头纵棱','hand',{...bowl,x:627,y:420,z:2.82,title:'锥头纵棱',ty:202,size:124,sub:'从尖端延伸到根部',small:55,offset:96}],
 ['02','液面示意','hand',{...bowl,x:627,y:-105,z:2.05,title:'液面看得见',ty:997,size:121,sub:'烟灰色透明接汁碗',small:54,offset:97,effect:'bowl',juice:true,alpha:86,ex:505.5,ey:696,ew:465,eh:128}],
 ['02','倒口标注','hand',{...bowl,x:74,y:-64,z:2.94,title:'右侧倒口',tx:1150,ty:221,size:117,sub:'对准杯口再倾倒',small:51,offset:93,align:'right',pin:true,px:506+695/2.94,py:326+827/2.94,elbow:604,line:'#693613'}],
 ['02','白底全貌','',{mode:'white',x:627,y:627,z:1.8,ax:506,ay:546}],
 ['01','台灯 · 床头','bg13',{x:373,y:589,z:1.2,fade:16,title:'床头一盏灯',align:'right',tx:1150,ty:202,size:82}],
 ['03','饭盒 · 桌面','bg36',{x:604,y:686,z:1.09,title:'层叠饭盒',ty:153,ink:'#132938'}],
 ['04','衬衫 · 门襟','',{x:627,y:793,ax:500,ay:390,z:1.95,title:'格纹与门襟',ink:'#1f3650',paper:'#edf2f5'}],
 ['05','双鞋 · 配色','',{title:'蓝黄拼色',sub:'白色交叉鞋带',paper:'#eef4f9',ink:'#162c46',z:1.59,y:717}],
 ['06','耳机 · 旋钮','',{ax:744,ay:516,x:489,y:768,z:2.45,title:'右侧旋钮',align:'right',tx:1110,ty:185,pin:true,px:775,py:529,paper:'#e7edf3',ink:'#193147'}],
 ['07','咖啡 · 原标','bg72',{ax:500,ay:500,x:803,y:493,z:1}],
 ['08','洗手液 · 原标','bg86',{ax:500,ay:500,x:281,y:684,z:.84,title:'双手揉搓',tx:1100,ty:198,align:'right',ink:'#163e31'}],
 ['09','手袋 · 提把','',{ax:500,ay:300,x:627,y:681,z:2.26,title:'拱形提把',ink:'#1b2958',paper:'#f1f2f6'}],
 ['10','会议椅 · 腰部','',{ax:515,ay:410,x:627,y:838,z:2.21,title:'腰部开口',paper:'#f7f3f2',ink:'#471513'}]
]
export function material(name){
 return '/materials/'+name+'.png'
}