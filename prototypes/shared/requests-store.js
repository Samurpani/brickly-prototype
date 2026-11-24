// Shared requests store: "Bricly, do this for us". Used by Bricly Admin (prototypes/admin/) and the customer app (prototypes/v3/).
// Both prototypes are served from the same origin, so they share this through localStorage, which lets the full
// request → Bricly works it → customer checks → live loop be demoed in two tabs. Seed data is the starting state.
(function(){
const KEY='bricly.requests', H=36e5, D=24*H, NOW=Date.now();
// One working day per request, skipping weekends.
function dueFrom(t){let d=new Date(t+D);while([0,6].includes(d.getDay()))d=new Date(d.getTime()+D);return d.getTime();}
const TYPES={
  newdev:{label:'New development',steps:[['files','Files'],['details','Details'],['units','Units'],['plans','Floor plans'],['renders','Renders'],['send','Check and send']],sections:['details','units','plans','renders']},
  units:{label:'Import units',steps:[['files','Files'],['columns','Columns'],['changes','Changes'],['send','Check and send']],sections:['units']},
  plans:{label:'Floor plans',steps:[['files','Files'],['match','Match to units'],['levels','Place on level plans'],['send','Check and send']],sections:['plans']},
  renders:{label:'Renders and images',steps:[['files','Files'],['tag','Tag'],['send','Check and send']],sections:['renders']},
};
const STATUS={new:'New',reading:'Bricly AI is reading',needs_us:'Needs us',waiting_customer:'Waiting for customer',with_customer:'With customer',done:'Done'};
const SECTION={details:'Details',units:'Units',plans:'Floor plans',renders:'Renders'};

let fid=0;
const f=(name,kind,conf,extra={})=>({id:'F'+(++fid),name,kind,conf,...extra});
function units42(){
  const types=[['2 bed',96,365000],['3 bed',128,465000],['1 bed',68,285000]],out=[];
  ['A','B','C'].forEach(b=>{for(let fl=1;fl<=5;fl++)for(let n=1;n<=3;n++){if(out.length>=42)return;
    const [t,m2,p]=fl===5&&n===1?['Penthouse',165,690000]:types[n-1];
    out.push({id:`${b}-${fl}0${n}`,block:b,floor:fl,type:t,beds:t==='Penthouse'?3:+t[0],m2,price:p+fl*6000,status:'Available',conf:0.97});}});
  out[4].price=null;out[4].conf=0.4;out[11].status='Reserved?';out[11].conf=0.55;out.push({...out[20],conf:0.5,dup:true});
  return out;
}
function seed(){
  fid=0;
  return {v:1,items:[
    {id:'RQ-1042',type:'newdev',ws:'vella',wsName:'Vella Developments',dev:{id:'vinci',name:'Vinci'},title:'New development · Vinci',status:'needs_us',source:'customer',
      by:{name:'Joseph Vella',email:'joseph@vella.mt',role:'owner'},manager:{name:'Karl Zammit',email:'karl@vella.mt'},createdAt:NOW-20*H,due:dueFrom(NOW-20*H),assignee:null,
      note:'Prices are in the Excel. Floor plans are one PDF per unit. Renders are a mix, some are the penthouse only.',
      files:[f('Vinci availability Nov 2026.xlsx','availability',0.98,{rows:43}),f('Vinci price list.pdf','pricelist',0.9,{pages:3}),
        ...['A','B','C'].map(b=>f(`Vinci floor plans Block ${b}.zip`,'plans',0.95,{count:b==='C'?12:15})),
        f('Level plans all blocks.pdf','levels',0.88,{pages:15}),f('Vinci renders.zip','renders',0.96,{count:18}),f('Vinci brochure 2026.pdf','brochure',0.93,{pages:24}),f('Specification.docx','spec',0.84),f('IMG_2231.HEIC','unknown',0.3)],
      steps:{files:'look',details:'ai',units:'look',plans:'look',renders:'look',send:'todo'},
      work:{details:{name:'Vinci',location:'Triq il-Qammieħ, Mellieħa',type:'Multi-block, 3 blocks (A, B, C)',completion:'Q4 2027',launch:'Planned 18 Jan 2027',plan:'10% on promise of sale · 20% at shell · 70% on deed',amenities:'Pool, gym, underground parking'},
        columns:[['Unit','Unit reference',0.99],['Blk','Block',0.97],['Lvl','Floor',0.96],['Type','Unit type',0.93],['Int m2','Internal area · m²',0.91],['Price €','Listing price',0.95],['Status','Status',0.72],['Notes','Don’t import',0.8]],
        units:units42(),plansMatched:39,plansTotal:42,rendersTotal:18,rendersTagged:12},
      questions:[],sections:{},feedback:[],history:[{at:NOW-20*H,who:'Joseph Vella',text:'Submitted the setup wizard with 10 files'},{at:NOW-19.6*H,who:'Bricly AI',text:'Read 10 files: 42 units, 42 floor plans, 18 renders. 9 things need a look.'}]},
    {id:'RQ-1039',type:'newdev',ws:'onyx',wsName:'Onyx Group',dev:{id:'onyx',name:'Onyx Rise'},title:'New development · Onyx Rise',status:'waiting_customer',source:'customer',
      by:{name:'Diane Abela',email:'diane@onyx.mt',role:'owner'},createdAt:NOW-3*D,due:dueFrom(NOW-3*D),assignee:'anna',note:'',
      files:[f('Onyx Rise schedule.pdf','pricelist',0.7,{pages:14}),f('Onyx renders.zip','renders',0.95,{count:9})],
      steps:{files:'checked',details:'checked',units:'look',plans:'todo',renders:'ai',send:'todo'},work:{},
      questions:[{at:NOW-2*D,by:'Anna Borg',text:'Could you send the price list as Excel, or the floor plans per unit? The PDF schedule has no unit references for Block B.'}],
      sections:{},feedback:[],history:[{at:NOW-3*D,who:'Diane Abela',text:'Submitted the setup wizard with 2 files'},{at:NOW-2*D,who:'Anna Borg',text:'Asked the customer for the price list as Excel'}]},
    {id:'RQ-1044',type:'units',ws:'mercury',wsName:'Mercury Holdings',dev:{id:'mercury',name:'Mercury Tower'},title:'Price and availability update · Mercury Tower',status:'needs_us',source:'customer',
      by:{name:'Chris Galea',email:'chris@mercury.mt',role:'manager'},createdAt:NOW-6*H,due:dueFrom(NOW-6*H),assignee:null,note:'New prices from 1 December. Three units sold off-system last week.',
      files:[f('MT price list Dec.xlsx','availability',0.97,{rows:180})],steps:{files:'checked',columns:'ai',changes:'look',send:'todo'},
      work:{changes:{added:2,changed:41,removed:0,protected:3}},questions:[],sections:{},feedback:[],history:[{at:NOW-6*H,who:'Chris Galea',text:'Sent a unit list to Bricly'}]},
    {id:'RQ-1045',type:'plans',ws:'gozo',wsName:'Gozo Heritage Homes',dev:{id:'xaghra',name:'Xagħra Farmhouses'},title:'Floor plans · Xagħra Farmhouses',status:'reading',source:'customer',
      by:{name:'Rose Portelli',email:'rose@gozoheritage.mt',role:'owner'},createdAt:NOW-25*60e3,due:dueFrom(NOW-25*60e3),assignee:null,note:'Updated plans after the architect’s revision.',
      files:Array.from({length:12},(_,i)=>f(`XF${String(i+1).padStart(2,'0')} plan rev C.pdf`,'plans',0.9)),steps:{files:'ai',match:'todo',levels:'todo',send:'todo'},work:{readPct:58},
      questions:[],sections:{},feedback:[],history:[{at:NOW-25*60e3,who:'Rose Portelli',text:'Sent 12 floor plans to Bricly'}]},
    {id:'RQ-1037',type:'renders',ws:'sliema',wsName:'Sliema Shores Ltd',dev:{id:'lalex',name:'La Lex'},title:'Renders · La Lex',status:'with_customer',source:'customer',
      by:{name:'Mark Galea',email:'mark@lalex.mt',role:'owner'},createdAt:NOW-2*D,due:dueFrom(NOW-2*D),assignee:'anna',note:'',
      files:[f('La Lex interiors.zip','renders',0.96,{count:14})],steps:{files:'checked',tag:'checked',send:'checked'},work:{},
      questions:[],sections:{renders:'pending'},feedback:[],sentAt:NOW-5*H,history:[{at:NOW-2*D,who:'Mark Galea',text:'Sent 14 renders to Bricly'},{at:NOW-5*H,who:'Anna Borg',text:'Sent to the customer to check'}]},
    {id:'RQ-1031',type:'units',ws:'vella',wsName:'Vella Developments',dev:{id:'dolphin',name:'Dolphin Court'},title:'Availability update · Dolphin Court',status:'done',source:'customer',
      by:{name:'Maria Spiteri',email:'maria@vella.mt',role:'manager'},createdAt:NOW-9*D,due:dueFrom(NOW-9*D),assignee:'anna',note:'',
      files:[f('Dolphin Court availability.xlsx','availability',0.99,{rows:62})],steps:{files:'checked',columns:'checked',changes:'checked',send:'checked'},work:{changes:{added:0,changed:8,removed:0,protected:1}},
      questions:[],sections:{units:'ok'},feedback:[],sentAt:NOW-8*D,doneAt:NOW-7*D,history:[{at:NOW-9*D,who:'Maria Spiteri',text:'Sent a unit list to Bricly'},{at:NOW-8*D,who:'Anna Borg',text:'Sent to the customer to check'},{at:NOW-7*D,who:'Maria Spiteri',text:'Applied the changes'}]},
  ]};
}
let cache=null;
function load(){if(cache)return cache;try{const r=JSON.parse(localStorage.getItem(KEY)||'null');if(r&&r.v===1){cache=r;return r;}}catch(e){}cache=seed();save();return cache;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(cache));}catch(e){}window.dispatchEvent(new CustomEvent('bricly:requests'));}
// Another tab changed the requests: reload and tell listeners.
window.addEventListener('storage',e=>{if(e.key===KEY){cache=null;window.dispatchEvent(new CustomEvent('bricly:requests'));}});
window.BR={
  KEY,TYPES,STATUS,SECTION,dueFrom,
  all:()=>load().items,
  get:id=>load().items.find(r=>r.id===id),
  forWs:ws=>load().items.filter(r=>r.ws===ws),
  forDev:(ws,dev)=>load().items.filter(r=>r.ws===ws&&r.dev&&r.dev.id===dev),
  nextId:()=>'RQ-'+(Math.max(1000,...load().items.map(r=>+r.id.slice(3)))+1),
  add(r){load();const now=Date.now();const req={status:'new',source:'customer',createdAt:now,due:dueFrom(now),assignee:null,note:'',files:[],steps:{},work:{},questions:[],sections:{},feedback:[],history:[],...r,id:r.id||BR.nextId()};cache.items.unshift(req);save();return req;},
  update(id,fn){load();const r=cache.items.find(x=>x.id===id);if(r){fn(r);save();}return r;},
  log(id,who,text){return BR.update(id,r=>r.history.push({at:Date.now(),who,text}));},
  subscribe(fn){window.addEventListener('bricly:requests',fn);},
  reset(){cache=seed();save();},
};
})();
