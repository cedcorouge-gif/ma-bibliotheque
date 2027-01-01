/* version biblio-v13 */
'use strict';
/* ============ Constantes ============ */
const CLE='bibliotheque.v2', ANC='bibliotheque.v1';
const GENRES=['Roman','Classique','Policier & Thriller','Science-fiction & Fantasy','Poésie','Théâtre','Essai','Histoire','Philosophie','Psychologie','Sociologie & Anthropologie','Éducation','Cuisine','Jeunesse','BD & Manga','Géopolitique & Relations internationales','Religion','Sciences','Économie','Droit','Politique & Société','Écologie & Agriculture'];
const P_AI='Je l’ai',P_VEUX='Je le veux',P_EMP='Emprunté',POSS=[P_AI,P_VEUX,P_EMP];
const STATUTS=['À lire','En cours','Lu','Abandonné'],LANGUES=['Français','Anglais','Autre'],FORMATS=['Broché','Poche','Relié','Numérique','Audio'],ETAGERES=['Salon','Chambre','Bureau','Cave','Cartons'];
const COULEURS=['#7b2d26','#1f4e5f','#2f5233','#5a3d6b','#8a5a22','#24395c','#6e2446','#3f3a36'];
const CFG=window.BIBLIO_CONFIG||{};
const enLigne=()=>!!(CFG.url&&CFG.key);
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];

/* ============ Utilitaires ============ */
const lire=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}};
const ecrire=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').replace(/æ/gi,'ae').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const cle=l=>norm(l.titre)+'|'+norm(l.auteur);
const hasard=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const fr=(a,b)=>String(a||'').localeCompare(String(b||''),'fr');
/* les genres s’écrivent avec « & » (anciennement « / ») */
const genreNet=g=>String(g).trim().replace(/\s*\/\s*/g,' & ');
const genresDe=l=>String(l.genre||'').split(',').map(x=>x.trim()).filter(Boolean);
const nomAuteur=a=>{const p=String(a||'').split(/,| et /)[0].replace(/\(.*?\)/g,'').trim().split(/\s+/);return p[p.length-1]||'\uffff'};
const parAuteur=(a,b)=>fr(nomAuteur(a.auteur),nomAuteur(b.auteur))||fr(a.auteur,b.auteur)||fr(a.titre,b.titre);
const parTitre=(a,b)=>fr(a.titre,b.titre);
const aujourdhui=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const anneeDe=l=>/^\d{4}/.test(l.luLe||'')?+l.luLe.slice(0,4):null;
const moisDe=l=>/^\d{4}-\d{2}/.test(l.luLe||'')?+l.luLe.slice(5,7):null;
const MOIS_EN=['january','february','march','april','may','june','july','august','september','october','november','december'];
const MOIS_FR=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
function parseDate(s){
  s=String(s||'').trim();const p=n=>String(n).padStart(2,'0');let m;
  if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);
  if(m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))return m[3]+'-'+p(m[2])+'-'+p(m[1]);
  if(m=s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/)){const i=MOIS_EN.indexOf(m[1].toLowerCase());if(i>=0)return m[3]+'-'+p(i+1)+'-'+p(m[2])}
  if(m=s.match(/^(\d{1,2})(?:er)?\s+([^\s\d]+)\s+(\d{4})/)){const i=MOIS_FR.indexOf(norm(m[2]));if(i>=0)return m[3]+'-'+p(i+1)+'-'+p(m[1])}
  return '';
}
const nombre=v=>{if(v===''||v==null)return '';const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:''};

/* ============ État ============ */
let livres=[],couvs={},idx=null;
/* Journal culturel : sorties (théâtre, cinéma, musée…) et rôles (répliques à apprendre), synchronisés dans la table « journal » */
let journal=[];
const saleJ=new Set();
const sale=new Set(),saleC=new Set();
let meta={sup:{},supJ:{},cursJ:0,journalAbsent:false,supC:{},cursL:0,cursC:0,lecteur:'',dernierSync:0,sauvDate:0,modifs:0,essais:[]};
function charger(){
  try{livres=JSON.parse(lire(CLE,'null'))}catch(e){livres=null}
  if(!Array.isArray(livres)){
    livres=[];
    try{const v1=JSON.parse(lire(ANC,'[]'));if(Array.isArray(v1)&&v1.length){livres=v1.map(x=>normaliser(x,{garderId:true}));livres.forEach(l=>{l.maj=Date.now();sale.add(l.id)});}}catch(e){}
  }
  try{const m=JSON.parse(lire(CLE+'.meta','{}'))||{};meta={...meta,...m};(m.sale||[]).forEach(i=>sale.add(i));(m.saleC||[]).forEach(i=>saleC.add(i))}catch(e){}
  livres=livres.map(l=>migrerLecture({...modele(),...l}));
  for(const l of livres)if(nettoyer(l))touch(l);
  try{const j=JSON.parse(lire(CLE+'.journal','[]'));journal=Array.isArray(j)?j.map(normaliserJ).filter(Boolean):[]}catch(e){journal=[]}
  (meta.saleJ||[]).forEach(i=>saleJ.add(i));if(!meta.supJ)meta.supJ={};
}
/* ---- modèle du journal ---- */
const T_CONCERT='Concert · Opéra · Danse'; /* identifiant enregistré ; à l’écran : « Concert » + précision */
const TYPES_SORTIE=['Théâtre','Cinéma','Musée',T_CONCERT,'Autre'],GENRES_CONCERT=['Concert','Opéra','Danse','Comédie musicale'];
/* cartes de mémoire (Réminiscences) : question / réponse, écrites à la main ou importées (Claude) */
function normCartes(a){return (Array.isArray(a)?a:[]).filter(c=>c&&String(c.q||'').trim()&&String(c.r||'').trim()).map(c=>({id:String(c.id||'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),q:String(c.q).trim(),r:String(c.r).trim(),src:c.src==='claude'?'claude':'moi'}))}
function normaliserJ(x){
  if(!x||typeof x!=='object')return null;
  const s=v=>String(v??'').trim();
  const id=s(x.id)||'j'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  if(x.kind==='memoire'){const b={};if(x.boites&&typeof x.boites==='object')for(const[k,v]of Object.entries(x.boites))if(v&&typeof v==='object')b[k]={b:Math.max(0,Math.min(6,+v.b||0)),n:+v.n||0,ok:+v.ok||0,ko:+v.ko||0};
    return {id,kind:'memoire',qui:s(x.qui),boites:b,themes:x.themes&&typeof x.themes==='object'?{...x.themes,...(Array.isArray(x.themes.genres)?{genres:x.themes.genres.map(genreNet)}:{})}:{},jours:(Array.isArray(x.jours)?x.jours:[]).map(String).slice(-400),maj:+x.maj||0,ajouteLe:+x.ajouteLe||Date.now()}}
  if(x.kind==='role')return {id,kind:'role',titre:s(x.titre),auteur:s(x.auteur),personnage:s(x.personnage),scene:s(x.scene),sortieId:s(x.sortieId),livreId:s(x.livreId),
    repliques:(Array.isArray(x.repliques)?x.repliques:[]).map(r=>({signalQui:s(r.signalQui),signal:s(r.signal),texte:s(r.texte),su:+r.su||0,rate:+r.rate||0,dernier:r.dernier==='su'||r.dernier==='rate'?r.dernier:''})).filter(r=>r.texte),
    maj:+x.maj||0,ajouteLe:+x.ajouteLe||Date.now()};
  const n=x.note===''||x.note==null||isNaN(parseFloat(String(x.note).replace(',','.')))?'':Math.min(10,Math.max(0,Math.round(parseFloat(String(x.note).replace(',','.'))*10)/10));
  const type=TYPES_SORTIE.includes(x.type)?x.type:x.type==='Exposition'?'Musée':GENRES_CONCERT.includes(x.type)?T_CONCERT:'Autre';
  const genreS=type!==T_CONCERT?'':GENRES_CONCERT.includes(x.genreS)?x.genreS:GENRES_CONCERT.includes(x.type)?x.type:'';
  return {id,kind:'sortie',type,genreS,statut:x.statut==='À voir'?'À voir':'Vu',
    titre:s(x.titre),auteur:s(x.auteur),mise:s(x.mise),distribution:s(x.distribution),lieu:s(x.lieu),date:parseDate(x.date),dateFin:parseDate(x.dateFin),
    avec:(Array.isArray(x.avec)?x.avec:s(x.avec).split(',')).map(v=>String(v).trim()).filter(Boolean),note:n,coeur:!!x.coeur,avis:s(x.avis),phrases:s(x.phrases),
    livreId:s(x.livreId),cartes:normCartes(x.cartes),maj:+x.maj||0,ajouteLe:+x.ajouteLe||Date.now()};
}
const touchJ=o=>{dernierMaj=Math.max(Date.now(),dernierMaj+1);o.maj=dernierMaj;saleJ.add(o.id)};
const sorties=()=>journal.filter(o=>o.kind==='sortie');
const roles=()=>journal.filter(o=>o.kind==='role');
const memoires=()=>journal.filter(o=>o.kind==='memoire');
function sauver(){
  idx=null;meta.modifs=(meta.modifs||0)+1;
  if(!ecrire(CLE,JSON.stringify(livres)))alert("Enregistrement impossible : mémoire pleine ou navigation privée.");
  ecrire(CLE+'.journal',JSON.stringify(journal));
  ecrire(CLE+'.meta',JSON.stringify({...meta,sale:[...sale],saleC:[...saleC],saleJ:[...saleJ]}));
  if(typeof planifierSync==='function')planifierSync();
}
let dernierMaj=0;
const touch=l=>{dernierMaj=Math.max(Date.now(),dernierMaj+1);l.maj=dernierMaj;sale.add(l.id)};

/* ============ Modèle d'une fiche ============ */
const modele=()=>({id:'',titre:'',auteur:'',genre:'',coeur:false,note:'',parution:'',possession:P_AI,statut:'',luPar:[],luLe:'',souhaitePar:'',serie:'',tome:'',editeur:'',langue:'',format:'',etagere:'',pretea:'',pages:'',dans:[],exemplaires:1,resume:'',citations:[],cartes:[],notes:'',lectures:[],encours:[],isbn:'',via:'Manuel',ajouteLe:0,aCompleter:false,maj:0});
function normaliser(x,{garderId=false,via='Import'}={}){
  const b=modele(),s=k=>String(x[k]??'').trim();
  b.id=garderId&&x.id?String(x.id):(x.id&&/^[\w-]{6,}$/.test(String(x.id))?String(x.id):uid());
  b.titre=s('titre');b.auteur=s('auteur');
  b.genre=(Array.isArray(x.genre)?x.genre:s('genre').split(',')).map(genreNet).filter(Boolean).filter(g=>!GENRES_RETIRES.includes(g)).join(', ');
  b.coeur=x.coeur===true||/^(true|oui|yes|1|x)$/i.test(s('coeur'));
  b.note=nombre(x.note);b.parution=nombre(x.parution);b.tome=nombre(x.tome);b.pages=nombre(x.pages);
  const np=norm(x.possession),envie=norm(x.statut)==='envie';
  b.possession=envie||np.startsWith('je le veux')||np==='envie'?P_VEUX:np.startsWith('emprunt')?P_EMP:P_AI;
  b.statut=envie?'':(STATUTS.find(t=>norm(t)===norm(x.statut))||'');
  b.luPar=(Array.isArray(x.luPar)?x.luPar:s('luPar').split(/[,;]/)).map(t=>String(t).trim()).filter(Boolean);
  b.luLe=parseDate(x.luLe);
  for(const k of ['serie','editeur','etagere','pretea','resume','notes','souhaitePar'])b[k]=s(k);
  b.langue=LANGUES.find(t=>norm(t)===norm(x.langue))||'';
  b.format=FORMATS.find(t=>norm(t)===norm(x.format))||'';
  const ex=parseInt(x.exemplaires);b.exemplaires=ex>0?ex:1;
  b.dans=Array.isArray(x.dans)?[...new Set(x.dans.map(String))]:[];
  b.citations=Array.isArray(x.citations)?x.citations.filter(c=>c&&c.texte).map(c=>({texte:String(c.texte),page:String(c.page||''),carnet:c.carnet!==false})):[];
  b.cartes=normCartes(x.cartes);
  b.isbn=[...new Set(String(x.isbn||'').split(/[,;/]+/).map(s=>isbnValide(s)||s.replace(/[^\dX]/gi,'')).filter(Boolean))].join(', ');
  b.via=['Manuel','Photo','ISBN','Import'].includes(x.via)?x.via:via;
  b.ajouteLe=Number(x.ajouteLe)||Date.now();
  b.aCompleter=x.aCompleter===true||/^(true|oui|yes)$/i.test(s('aCompleter'));
  b.lectures=Array.isArray(x.lectures)?x.lectures.filter(r=>r&&typeof r==='object').map(r=>({qui:String(r.qui||'').trim(),date:parseDate(r.date)})):[];
  b.encours=Array.isArray(x.encours)?x.encours.map(String).filter(Boolean):[];
  b.maj=Number(x.maj)||0;
  migrerLecture(b);
  return b;
}
/* Lectures : une fiche peut avoir plusieurs lectures (relectures, lecteurs différents).
   lectures = [{qui, date}] (lectures terminées) ; encours = prénoms qui le lisent en ce moment.
   luPar / luLe restent comme résumé (tous les lecteurs / date de la dernière lecture). */
function migrerLecture(l){
  if(!Array.isArray(l.lectures))l.lectures=[];
  if(!Array.isArray(l.encours))l.encours=[];
  if(!l.lectures.length&&l.statut==='Lu'&&(l.luPar.length||l.luLe))l.lectures=(l.luPar.length?l.luPar:['']).map(q=>({qui:q,date:l.luLe||''}));
  if(!l.encours.length&&l.statut==='En cours'&&l.luPar.length)l.encours=[...l.luPar];
  return l;
}
function majLecture(l){
  l.lectures.sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  l.luPar=[...new Set([...l.lectures.map(r=>r.qui),...l.encours].filter(Boolean))];
  l.luLe=l.lectures.map(r=>r.date).filter(Boolean).sort().pop()||'';
  if(l.encours.length)l.statut='En cours';else if(l.lectures.length&&(l.statut===''||l.statut==='À lire'||l.statut==='En cours'))l.statut='Lu';
  else if(!l.lectures.length&&!l.encours.length&&(l.statut==='Lu'||l.statut==='En cours'))l.statut='';
}
/* toutes les lectures de la bibliothèque, une ligne par lecture */
const toutesLectures=()=>livres.flatMap(l=>l.lectures.map(r=>({l,qui:r.qui,date:r.date})));
const anneeL=r=>/^\d{4}/.test(r.date||'')?+r.date.slice(0,4):null;
const moisL=r=>/^\d{4}-\d{2}/.test(r.date||'')?+r.date.slice(5,7):null;
/* Ancienne version : l'année de parution avait parfois été rangée dans « Mes notes ». On la remet à sa place. */
/* genres retirés de la liste : on les enlève aussi des fiches */
const GENRES_RETIRES=['Biographie / Mémoires','Biographie & Mémoires'];
function nettoyerGenres(l){const g=genresDe(l),k=[...new Set(g.map(genreNet))].filter(x=>!GENRES_RETIRES.includes(x));if(k.join('|')===g.join('|'))return false;l.genre=k.join(', ');return true}
const nettoyer=l=>{const a=nettoyerNotes(l),b=nettoyerGenres(l);return a||b};
function nettoyerNotes(l){
  if(!l.notes)return false;
  let annee='';
  const garde=l.notes.split('\n').filter(ligne=>{
    const reste=norm(ligne).replace(/\b(1re|1ere|premiere|parution|publication|publie|parue?|en|annee|date|de|d|edition|originale)\b/g,'').replace(/[^0-9a-z]/g,'');
    if(/^(1[0-9]|20)\d\d$/.test(reste)){annee=reste;return false}return true});
  if(!annee)return false;
  l.notes=garde.join('\n').trim();if(l.parution==='')l.parution=+annee;return true;
}

/* ============ Index de recherche et coffrets ============ */
function index(){
  if(idx)return idx;
  const parId=new Map(livres.map(l=>[l.id,l])),enfants={};
  for(const l of livres)for(const p of l.dans)(enfants[p]||=[]).push(l);
  const texte=new Map();
  for(const l of livres)texte.set(l.id,norm([l.titre,l.auteur,l.genre,l.isbn,l.serie,l.editeur,...(enfants[l.id]||[]).map(e=>e.titre)].join(' ')));
  return idx={parId,enfants,texte};
}
const contient=l=>index().enfants[l.id]||[];
const contenuDans=l=>l.dans.map(i=>index().parId.get(i)).filter(Boolean);
const possedes=()=>livres.filter(l=>l.possession===P_AI&&!l.dans.length);

/* ============ Couvertures (IndexedDB) ============ */
const idb=new Promise(ok=>{try{const r=indexedDB.open('bibliotheque-couv',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch(e){ok(null)}});
async function chargerCouv(){const db=await idb;if(!db)return;await new Promise(ok=>{try{const m={};const rq=db.transaction('c').objectStore('c').openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){m[c.key]=c.value;c.continue()}else{couvs=m;ok()}};rq.onerror=()=>ok()}catch(e){ok()}})}
async function idbOp(mode,fn){const db=await idb;if(!db)return;return new Promise(ok=>{try{const t=db.transaction('c',mode);fn(t.objectStore('c'));t.oncomplete=()=>ok();t.onerror=t.onabort=()=>ok()}catch(e){ok()}})}
const setCouv=(id,v,local=false)=>{couvs[id]=v;if(!local)saleC.add(id);return idbOp('readwrite',s=>s.put(v,id))};
const delCouv=(id,local=false)=>{delete couvs[id];if(!local){saleC.add(id)}return idbOp('readwrite',s=>s.delete(id))};
async function reduire(bmp){const sc=Math.min(1,160/bmp.width),c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.72)}
async function fichierVersImage(f){try{return await reduire(await createImageBitmap(f))}catch(e){alert("Cette image est illisible.");return undefined}}
async function urlVersImage(u){try{const r=await fetch(u,{mode:'cors'});if(!r.ok)return null;const b=await r.blob();if(b.size<600)return null;return await reduire(await createImageBitmap(b))}catch(e){return null}}

/* ============ Synchronisation (Supabase) ============ */
let erreurSync='',session=null,etatSync=enLigne()?'login':'local',enCours=false,tSync=null;
try{session=JSON.parse(lire(CLE+'.session','null'))}catch(e){}
if(session)etatSync='attente';
const memoSession=()=>ecrire(CLE+'.session',JSON.stringify(session));
async function connecter(code){
  const r=await fetch(CFG.url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:CFG.key,'Content-Type':'application/json'},body:JSON.stringify({email:CFG.email,password:code})});
  if(r.status===400||r.status===401||r.status===422)throw new Error('code');
  if(!r.ok)throw new Error('http');
  const d=await r.json();session={access_token:d.access_token,refresh_token:d.refresh_token,exp:Date.now()+(d.expires_in||3600)*1000};memoSession();
}
async function jeton(){
  if(!session)return null;
  if(Date.now()<session.exp-60000)return session.access_token;
  const r=await fetch(CFG.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:CFG.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
  if(r.status>=400&&r.status<500){session=null;memoSession();return null}
  if(!r.ok)throw new Error('http');
  const d=await r.json();session={access_token:d.access_token,refresh_token:d.refresh_token,exp:Date.now()+(d.expires_in||3600)*1000};memoSession();return session.access_token;
}
async function rest(chemin,{methode='GET',corps,entetes={}}={}){
  const t=await jeton();if(!t)throw new Error('auth');
  const r=await fetch(CFG.url+'/rest/v1/'+chemin,{method:methode,headers:{apikey:CFG.key,Authorization:'Bearer '+t,'Content-Type':'application/json',...entetes},body:corps?JSON.stringify(corps):undefined});
  if(r.status===401){session=null;memoSession();throw new Error('auth')}
  if(!r.ok){let m='';try{m=(await r.json()).message||''}catch(e){}const er=new Error('http '+r.status);er.detail=m;throw er}
  const txt=await r.text();return txt?JSON.parse(txt):null;
}
function planifierSync(){if(!enLigne()||!session)return;clearTimeout(tSync);tSync=setTimeout(()=>synchroniser(),1500)}
async function synchroniser(){
  if(!enLigne())return;
  if(!session){etatSync='login';majSync();return}
  if(enCours)return;
  enCours=true;etatSync='attente';majSync();
  try{
    /* 1. récupérer ce qui a changé en ligne */
    let changed=false;
    let cur=meta.cursL;
    for(;;){
      const rows=await rest(`livres?select=id,data,updated_at,deleted&updated_at=gte.${cur}&order=updated_at.asc&limit=500`);
      if(!rows||!rows.length)break;
      for(const r of rows){
        const i=livres.findIndex(l=>l.id===r.id),loc=i>=0?livres[i]:null;
        if(loc&&sale.has(loc.id)&&loc.maj>=r.updated_at)continue;
        if(r.deleted){if(loc&&loc.maj<=r.updated_at){livres.splice(i,1);sale.delete(r.id);delCouv(r.id,true);changed=true}}
        else if(!loc||loc.maj<r.updated_at){const b=migrerLecture({...modele(),...r.data,id:r.id,maj:r.updated_at});if(loc)livres[i]=b;else livres.push(b);sale.delete(r.id);changed=true}
        else if(loc&&loc.maj>r.updated_at&&!sale.has(loc.id)){sale.add(loc.id)}
      }
      const dern=rows[rows.length-1].updated_at;
      if(rows.length<500){cur=dern;break}
      cur=dern===cur?dern+1:dern;
    }
    meta.cursL=Math.max(meta.cursL,cur);
    for(const l of livres)if(nettoyer(l)){touch(l);changed=true}
    for(;;){
      const rows=await rest(`couvertures?select=id,data,updated_at&updated_at=gt.${meta.cursC}&order=updated_at.asc&limit=100`);
      if(!rows||!rows.length)break;
      for(const r of rows){if(saleC.has(r.id))continue;if(r.data){await setCouv(r.id,r.data,true)}else{await delCouv(r.id,true)}changed=true}
      meta.cursC=rows[rows.length-1].updated_at;
      if(rows.length<100)break;
    }
    /* 2. envoyer ce qui a changé ici */
    const env=[...sale].map(id=>livres.find(l=>l.id===id)).filter(Boolean);
    for(let i=0;i<env.length;i+=200){
      const lot=env.slice(i,i+200);
      await rest('livres?on_conflict=id',{methode:'POST',entetes:{Prefer:'resolution=merge-duplicates,return=minimal'},corps:lot.map(l=>({id:l.id,data:l,updated_at:l.maj,deleted:false}))});
      lot.forEach(l=>sale.delete(l.id));
    }
    const vivants=new Set(livres.map(l=>l.id));
    for(const id of Object.keys(meta.sup))if(vivants.has(id))delete meta.sup[id];
    const sup=Object.entries(meta.sup);
    if(sup.length){await rest('livres?on_conflict=id',{methode:'POST',entetes:{Prefer:'resolution=merge-duplicates,return=minimal'},corps:sup.map(([id,t])=>({id,data:{},updated_at:t,deleted:true}))});meta.sup={}}
    const cs=[...saleC];
    for(let i=0;i<cs.length;i+=20){
      const lot=cs.slice(i,i+20);
      await rest('couvertures?on_conflict=id',{methode:'POST',entetes:{Prefer:'resolution=merge-duplicates,return=minimal'},corps:lot.map(id=>({id,data:couvs[id]||null,updated_at:Date.now()}))});
      lot.forEach(id=>saleC.delete(id));
    }
    if(await synchroJournal())changed=true;
    meta.dernierSync=Date.now();etatSync='ok';
    ecrire(CLE,JSON.stringify(livres));ecrire(CLE+'.journal',JSON.stringify(journal));ecrire(CLE+'.meta',JSON.stringify({...meta,sale:[...sale],saleC:[...saleC],saleJ:[...saleJ]}));idx=null;
    if(changed&&typeof afficher==='function')afficher();
  }catch(e){
    /* « hors ligne » seulement si le réseau manque ; sinon la base a répondu par une erreur */
    etatSync=e.message==='auth'?'login':e.message.startsWith('http')?'erreur':'hors';
    erreurSync=e.message.startsWith('http')?(e.message+(e.detail?' : '+e.detail:'')):'';
    if(e.message==='auth'&&typeof ouvrirConnexion==='function')ouvrirConnexion();
  }
  enCours=false;majSync();
}

/* Synchronisation du journal (table « journal », même principe que les livres).
   Si la table n'existe pas encore dans Supabase, le journal reste sur l'appareil, sans bloquer les livres. */
async function synchroJournal(){
  let changed=false,cur=meta.cursJ||0;
  try{
    for(;;){
      const rows=await rest(`journal?select=id,data,updated_at,deleted&updated_at=gte.${cur}&order=updated_at.asc&limit=500`);
      if(!rows||!rows.length)break;
      for(const r of rows){
        const i=journal.findIndex(o=>o.id===r.id),loc=i>=0?journal[i]:null;
        if(loc&&saleJ.has(loc.id)&&loc.maj>=r.updated_at)continue;
        if(r.deleted){if(loc&&loc.maj<=r.updated_at){journal.splice(i,1);saleJ.delete(r.id);delCouv(r.id,true);changed=true}}
        else if(!loc||loc.maj<r.updated_at){const o=normaliserJ({...r.data,id:r.id,maj:r.updated_at});if(o){if(loc)journal[i]=o;else journal.push(o);saleJ.delete(r.id);changed=true}}
      }
      const dern=rows[rows.length-1].updated_at;
      if(rows.length<500){cur=dern;break}
      cur=dern===cur?dern+1:dern;
    }
    meta.cursJ=Math.max(meta.cursJ||0,cur);meta.journalAbsent=false;
  }catch(e){
    if(/^http (404|400)/.test(e.message)||/journal/.test(e.detail||'')){meta.journalAbsent=true;return changed}
    throw e;
  }
  const env=[...saleJ].map(id=>journal.find(o=>o.id===id)).filter(Boolean);
  for(let i=0;i<env.length;i+=200){
    const lot=env.slice(i,i+200);
    await rest('journal?on_conflict=id',{methode:'POST',entetes:{Prefer:'resolution=merge-duplicates,return=minimal'},corps:lot.map(o=>({id:o.id,data:o,updated_at:o.maj,deleted:false}))});
    lot.forEach(o=>saleJ.delete(o.id));
  }
  const vivants=new Set(journal.map(o=>o.id));
  for(const id of Object.keys(meta.supJ))if(vivants.has(id))delete meta.supJ[id];
  const sup=Object.entries(meta.supJ);
  if(sup.length){await rest('journal?on_conflict=id',{methode:'POST',entetes:{Prefer:'resolution=merge-duplicates,return=minimal'},corps:sup.map(([id,t])=>({id,data:{},updated_at:t,deleted:true}))});meta.supJ={}}
  return changed;
}

/* ============ Import / export ============ */
function telecharger(file){const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
async function exporter(){
  const nom='bibliotheque-'+new Date().toISOString().slice(0,10)+'.json';
  const data={livres:livres.map(l=>couvs[l.id]?{...l,couverture:couvs[l.id]}:l),journal:journal.map(o=>couvs[o.id]?{...o,photo:couvs[o.id]}:o)};
  const file=new File([JSON.stringify(data,null,1)],nom,{type:'application/json'});
  /* sur téléphone : menu de partage (Fichiers, Drive, mail…) ; sur ordinateur : téléchargement direct */
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
  telecharger(file);
}
const csvCell=v=>{v=String(v??'');return /[";\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const COLONNES=[['titre','Titre'],['auteur','Auteur'],['genre','Genre'],['coeur','Coup de cœur'],['note','Note'],['parution','Première parution'],['possession','Possession'],['statut','Statut de lecture'],['luPar','Lu par'],['luLe','Lu le'],['serie','Série'],['tome','Tome'],['editeur','Éditeur'],['langue','Langue'],['format','Format'],['etagere','Étagère'],['pretea','Prêté à'],['souhaitePar','Souhaité par'],['pages','Pages'],['exemplaires','Exemplaires'],['contenuDans','Contenu dans'],['contient','Contient'],['resume','Résumé'],['citations','Citations favorites'],['isbn','ISBN'],['via','Ajouté via'],['aCompleter','À compléter'],['notes','Notes']];
function exporterCSV(){
  const lignes=[COLONNES.map(c=>c[1]).join(';')];
  for(const l of livres){
    const v={...l,coeur:l.coeur?'Oui':'',aCompleter:l.aCompleter?'Oui':'',luPar:l.luPar.join(', '),contenuDans:contenuDans(l).map(x=>x.titre).join(', '),contient:contient(l).map(x=>x.titre).join(', '),citations:l.citations.map(c=>c.texte).join(' || ')};
    lignes.push(COLONNES.map(([k])=>csvCell(v[k])).join(';'));
  }
  telecharger(new File(['\uFEFF'+lignes.join('\r\n')],'bibliotheque-'+new Date().toISOString().slice(0,10)+'.csv',{type:'text/csv'}));
}
function modeleCSV(){telecharger(new File(['\uFEFF'+COLONNES.map(c=>c[1]).join(';')+'\r\n'],'modele-bibliotheque.csv',{type:'text/csv'}))}
function parseCSV(t){
  const prem=t.split(/\r?\n/)[0];
  const sep=[';','\t',','].map(c=>[c,prem.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;
    else if(c===sep){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}
    else f+=c}
  if(f!==''||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.some(x=>x.trim()));
}
const ALIAS={titre:['titre','title','livre','nom'],auteur:['auteur','auteurs','author','ecrivain'],genre:['genre','genres','categorie','categories','theme','rayon'],coeur:['coup de coeur','coeur','favori'],note:['note','note 10'],parution:['premiere parution','parution','annee'],possession:['possession'],statut:['statut','statut de lecture','status','etat'],luPar:['lu par'],luLe:['lu le'],serie:['serie'],tome:['tome'],editeur:['editeur','editions'],langue:['langue'],format:['format'],etagere:['etagere'],pretea:['prete a'],souhaitePar:['souhaite par'],pages:['pages','nombre de pages'],exemplaires:['exemplaires'],contenuDans:['contenu dans'],contient:['contient'],resume:['resume','summary','description'],citations:['citations','citation','citations favorites'],isbn:['isbn','ean','code barre','codebarre'],via:['ajoute via'],aCompleter:['a completer'],notes:['notes','commentaire','commentaires']};
const sansLien=s=>String(s||'').split(/\s*\(https?:\/\/[^)]*\)\s*,?\s*/).map(x=>x.trim().replace(/^,\s*/,'')).filter(Boolean);
function csvVersLivres(t){
  const rows=parseCSV(t);if(!rows.length)return [];
  const idxc={};rows[0].forEach((h,i)=>{const n=norm(h);for(const k in ALIAS)if(!(k in idxc)&&ALIAS[k].includes(n))idxc[k]=i});
  let data=rows;
  if('titre' in idxc)data=rows.slice(1);else{idxc.titre=0;idxc.auteur=1}
  return data.map(r=>{const o={};for(const k in idxc)o[k]=(r[idxc[k]]||'').trim();
    o.citations=o.citations?o.citations.split('||').map(s=>({texte:s.trim()})).filter(c=>c.texte):[];
    if(o.ajouteLe)delete o.ajouteLe;return o});
}
async function lireTexte(fic){const buf=await fic.arrayBuffer();try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){return new TextDecoder('windows-1252').decode(buf)}}
/* complète seulement les champs vides d'une fiche existante avec ceux d'une fiche importée */
function completerFiche(l,x){
  let ch=false;
  for(const k of ['auteur','genre','serie','editeur','langue','format','etagere','pretea','souhaitePar','resume','notes','luLe','isbn','statut'])if(!l[k]&&x[k]){l[k]=x[k];ch=true}
  for(const k of ['note','parution','tome','pages'])if(l[k]===''&&x[k]!==''){l[k]=x[k];ch=true}
  if(!l.coeur&&x.coeur){l.coeur=true;ch=true}
  if(!l.aCompleter&&x.aCompleter){l.aCompleter=true;ch=true}
  if(!l.luPar.length&&x.luPar.length){l.luPar=[...x.luPar];ch=true}
  if(!l.lectures.length&&x.lectures&&x.lectures.length){l.lectures=x.lectures.map(r=>({...r}));majLecture(l);ch=true}
  if(l.exemplaires<2&&x.exemplaires>1){l.exemplaires=x.exemplaires;ch=true}
  if(l.possession===P_AI&&x.possession!==P_AI&&!l.ajouteLe){l.possession=x.possession;ch=true}
  if(ch)touch(l);return ch;
}
function ajouterListe(items){
  const parCle=new Map(livres.map(l=>[cle(l),l])),parIsbn=new Map(livres.flatMap(l=>isbnsDe(l).map(i=>[i,l])));
  let n=0,comp=0,ign=0;const idMap={},liens=[],ajoutes=[],touches=[];
  for(const x of items){
    if(!x||!String(x.titre||'').trim()){ign++;continue}
    const b=normaliser(x,{via:'Import'});
    const ex=parCle.get(cle(b))||isbnsDe(b).map(i=>parIsbn.get(i)).find(Boolean);
    if(ex){
      idMap[b.id]=ex.id;
      if(ajoutes.includes(ex)){ign++}else if(completerFiche(ex,b)){comp++;touches.push([ex,b])}else ign++;
      if(x.contenuDans||x.contient)liens.push([ex,sansLien(x.contenuDans),sansLien(x.contient)]);
      continue;
    }
    touch(b);livres.push(b);ajoutes.push(b);parCle.set(cle(b),b);isbnsDe(b).forEach(i=>parIsbn.set(i,b));
    if(x.contenuDans||x.contient)liens.push([b,sansLien(x.contenuDans),sansLien(x.contient)]);
    if(typeof x.couverture==='string'&&/^(data:image\/|https:\/\/)/.test(x.couverture))setCouv(b.id,x.couverture);
    n++;
  }
  /* liens de coffrets : identifiants du fichier traduits vers ceux de la bibliothèque */
  const tr=i=>idMap[i]||i,vivants=new Set(livres.map(l=>l.id));
  for(const l of ajoutes)l.dans=[...new Set(l.dans.map(tr))].filter(i=>vivants.has(i)&&i!==l.id);
  for(const [l,b] of touches){for(const d of b.dans.map(tr))if(vivants.has(d)&&d!==l.id&&!l.dans.includes(d)){l.dans.push(d);touch(l)}}
  if(liens.length){
    const par=new Map();for(const l of livres)if(!par.has(norm(l.titre)))par.set(norm(l.titre),l);
    for(const [l,dans,cont] of liens){
      for(const t of dans){const p=par.get(norm(t));if(p&&p!==l&&!l.dans.includes(p.id)){l.dans.push(p.id);touch(l)}}
      for(const t of cont){const c=par.get(norm(t));if(c&&c!==l&&!c.dans.includes(l.id)){c.dans.push(l.id);touch(c)}}
    }
  }
  sauver();return [n,ign,comp];
}
function importerJournal(liste){
  let n=0;
  for(const x of liste||[]){const o=normaliserJ(x);if(!o)continue;const i=journal.findIndex(j=>j.id===o.id);
    if(i<0||journal[i].maj<o.maj){if(i<0)journal.push(o);else journal[i]=o;touchJ(o);n++;if(typeof x.photo==='string'&&/^data:image\//.test(x.photo))setCouv(o.id,x.photo)}}
  return n;
}
async function importerFichier(fic,remplacer){
  try{
    const t=(await lireTexte(fic)).replace(/^\uFEFF/,'');
    let items,nj=0;
    if(/^\s*[\[{]/.test(t)){const d=JSON.parse(t);items=Array.isArray(d)?d:(d.livres||[]);if(!Array.isArray(items))throw 0;if(d.journal)nj=importerJournal(d.journal);if(!items.length&&nj){sauver();return {n:0,ign:0,comp:0,j:nj}}}
    else items=csvVersLivres(t);
    if(remplacer){
      if(!items.length)throw 0;
      if(!confirm(`Remplacer les ${livres.length} livre(s) actuels (avec leurs notes, citations et couvertures) par les ${items.length} du fichier ?\n\nC’est définitif`+(enLigne()?' et cela s’appliquera aussi à l’autre lecteur après synchronisation.':'.')+`\nSi tu n’as pas sauvegardé, annule et utilise d’abord « Sauvegarder ».`))return;
      const t0=Date.now();for(const l of livres)meta.sup[l.id]=t0;
      livres=[];couvs={};sale.clear();saleC.clear();await idbOp('readwrite',s=>s.clear());
    }
    const gardeId=items.length&&items.every(x=>x&&x.id);
    const [n,ign,comp]=ajouterListe(items);
    return {n,ign,comp,j:nj};
  }catch(err){alert("Ce fichier n'est pas lisible. Utilise un fichier de sauvegarde (.json) ou un tableau CSV avec au moins la colonne Titre.");return null}
}

/* ============ ISBN : validation et recherche en ligne ============ */
/* un livre peut avoir plusieurs ISBN (exemplaires de deux éditions) : « 978…, 978… » */
const isbnsDe=l=>String(l.isbn||'').split(/[,;\s/]+/).filter(Boolean);
const aIsbn=(l,x)=>!!x&&isbnsDe(l).includes(x);
function isbnValide(s){
  s=String(s||'').replace(/[\s-]/g,'').toUpperCase();
  if(/^97[89]\d{10}$/.test(s)){let t=0;for(let i=0;i<12;i++)t+=+s[i]*(i%2?3:1);return (10-t%10)%10===+s[12]?s:null}
  if(/^\d{9}[\dX]$/.test(s)){let t=0;for(let i=0;i<9;i++)t+=+s[i]*(10-i);t+=s[9]==='X'?10:+s[9];if(t%11)return null;
    const b='978'+s.slice(0,9);let u=0;for(let i=0;i<12;i++)u+=+b[i]*(i%2?3:1);return b+(10-u%10)%10}
  return null;
}
const LANG={fr:'Français',en:'Anglais'};
function infoGoogle(v){
  const isbn=(v.industryIdentifiers||[]).find(i=>i.type==='ISBN_13')?.identifier||'';
  return {titre:v.title,auteur:(v.authors||[]).join(', '),editeur:v.publisher||'',pages:v.pageCount||'',langue:v.language?(LANG[v.language]||'Autre'):'',isbn,
    resume:String(v.description||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),
    url:v.imageLinks?.thumbnail?.replace('http:','https:').replace('&edge=curl','')};
}
/* Recherche en ligne d'un ISBN : plusieurs sources, de la plus riche à la plus complète pour les livres français.
   diagISBN garde l'état de chaque source pour expliquer un échec (quota, absent, inaccessible). */
let diagISBN=[];
const PAYS={fre:'Français',fra:'Français',eng:'Anglais',ger:'Allemand',deu:'Allemand',spa:'Espagnol',ita:'Italien'};
async function srcGoogle(isbn){
  const k=(window.BIBLIO_CONFIG||{}).googleKey;
  const r=await fetch('https://www.googleapis.com/books/v1/volumes?q=isbn:'+isbn+'&maxResults=1'+(k?'&key='+encodeURIComponent(k):''));
  if(r.status===429||r.status===403)return {etat:'quota'};
  if(!r.ok)return {etat:'erreur '+r.status};
  const it=(await r.json()).items?.[0];
  if(!it)return {etat:'absent'};
  let v=it.volumeInfo;
  /* la fiche abrégée n'a parfois pas tout : on lit la fiche complète du volume */
  if(!v.description||!v.pageCount){try{const r2=await fetch('https://www.googleapis.com/books/v1/volumes/'+it.id+(k?'?key='+encodeURIComponent(k):''));if(r2.ok)v={...v,...(await r2.json()).volumeInfo}}catch(e){}}
  return v?.title?{etat:'ok',info:infoGoogle(v)}:{etat:'absent'};
}
async function srcOpenLibrary(isbn){
  const r=await fetch('https://openlibrary.org/api/books?bibkeys=ISBN:'+isbn+'&format=json&jscmd=data');
  if(!r.ok)return {etat:'erreur '+r.status};
  const v=(await r.json())['ISBN:'+isbn];
  if(v?.title)return {etat:'ok',info:{titre:v.title+(v.subtitle?' : '+v.subtitle:''),auteur:(v.authors||[]).map(a=>a.name).join(', '),resume:'',editeur:(v.publishers||[])[0]?.name||'',pages:v.number_of_pages||'',langue:'',isbn:'',url:v.cover?.medium}};
  const r2=await fetch('https://openlibrary.org/search.json?isbn='+isbn+'&fields=title,author_name,publisher,number_of_pages_median,language&limit=1');
  if(!r2.ok)return {etat:'absent'};
  const d=(await r2.json()).docs?.[0];
  return d?.title?{etat:'ok',info:{titre:d.title,auteur:(d.author_name||[]).join(', '),resume:'',editeur:(d.publisher||[])[0]||'',pages:d.number_of_pages_median||'',langue:PAYS[(d.language||[])[0]]||'',isbn:'',url:''}}:{etat:'absent'};
}
/* Bibliothèque nationale de France : la plus complète pour les livres publiés en France */
async function srcBnF(isbn){
  const q=encodeURIComponent(`bib.isbn all "${isbn}"`);
  const r=await fetch('https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&query='+q+'&recordSchema=dublincore&maximumRecords=1');
  if(!r.ok)return {etat:'erreur '+r.status};
  const x=new DOMParser().parseFromString(await r.text(),'text/xml');
  const tous=n=>[...x.getElementsByTagNameNS('*',n)].map(e=>e.textContent.trim());
  const t=tous('title')[0];if(!t)return {etat:'absent'};
  const titre=t.split(' / ')[0].replace(/\s*\[[^\]]*\]\s*/g,' ').trim();
  const auteurs=tous('creator').filter(c=>!/traduct|illustr|préfac|éditeur scientifique/i.test(c)).map(c=>{const m=c.replace(/\s*\(.*$/,'').replace(/\.\s*Auteur.*$/,'').split(',').map(z=>z.trim());return m.length>1?m[1]+' '+m[0]:m[0]});
  const fmt=tous('format').join(' '),pages=(fmt.match(/(\d+)\s*p\./)||[])[1]||'';
  const ed=(tous('publisher')[0]||'').replace(/\s*\(.*$/,'');
  const lg=tous('language')[0]||'';
  return {etat:'ok',info:{titre,auteur:auteurs.slice(0,2).join(', '),resume:'',editeur:ed,pages:pages?+pages:'',langue:PAYS[lg]||'',isbn:'',url:''}};
}
async function chercherISBN(isbn){
  diagISBN=[];let info=null,reseau=false;
  for(const [nom,f] of [['Google Livres',srcGoogle],['BnF',srcBnF],['Open Library',srcOpenLibrary]]){
    let res;try{res=await f(isbn);reseau=true}catch(e){res={etat:'inaccessible'}}
    diagISBN.push({nom,etat:res.etat});
    if(res.info){
      if(!info)info=res.info;
      else for(const k of ['auteur','editeur','pages','langue','resume','url'])if(!info[k]&&res.info[k])info[k]=res.info[k];
      if(info.resume&&info.pages&&info.editeur)break;
    }
  }
  if(!info&&!reseau)throw new Error('reseau');
  if(!info)return null;
  if(!info.isbn)info.isbn=isbn;
  const c=(info.url&&await urlVersImage(info.url))||await urlVersImage('https://covers.openlibrary.org/b/isbn/'+isbn+'-M.jpg?default=false')||info.url;
  if(c)info.couverture=c;
  return info;
}
const diagTexte=()=>diagISBN.map(d=>d.nom+' : '+({ok:'trouvé',absent:'inconnu',quota:'refuse les demandes (quota atteint)',inaccessible:'inaccessible'}[d.etat]||d.etat)).join(' · ');
async function chercherTitre(l){
  const q=`intitle:${l.titre}`+(l.auteur?`+inauthor:${nomAuteur(l.auteur)}`:'');
  const r=await fetch('https://www.googleapis.com/books/v1/volumes?q='+encodeURIComponent(q).replace(/%2B/g,'+')+'&maxResults=5&langRestrict=fr');
  if(!r.ok)throw new Error('reseau');
  const t=norm(l.titre);
  for(const it of (await r.json()).items||[]){const v=it.volumeInfo;if(!v?.title)continue;const n=norm(v.title);if(n===t||(t.length>=6&&(n.startsWith(t)||t.startsWith(n)))){const info=infoGoogle(v);if(info.url){const c=await urlVersImage(info.url);if(c)info.couverture=c}return info}}
  return null;
}
/* complète seulement les champs vides ; renvoie true si quelque chose a changé */
async function enrichir(l){
  const info=l.isbn?await chercherISBN(isbnsDe(l)[0]):await chercherTitre(l);
  if(!info)return false;let ch=false;
  for(const k of ['auteur','editeur','pages','resume','langue'])if(!l[k]&&info[k]){l[k]=info[k];ch=true}
  if(!l.isbn&&isbnValide(info.isbn)){l.isbn=isbnValide(info.isbn);ch=true}
  if(info.couverture&&!couvs[l.id]){await setCouv(l.id,info.couverture);ch=true}
  if(l.auteur&&l.aCompleter){l.aCompleter=false;ch=true}
  if(ch)touch(l);
  return ch;
}

/* ============ Scanner de code-barres ============ */
let zxP;
const chargerZXing=()=>zxP||=new Promise((ok,ko)=>{if(window.ZXing)return ok();const s=document.createElement('script');s.src='zxing.min.js';s.onload=ok;s.onerror=()=>{zxP=null;ko(new Error('zxing'))};document.head.append(s)});
const S=$('#scan');
function scanner(o={}){return new Promise(resolve=>{
  let fini=false,stream=null,timer=null;
  const fin=v=>{if(fini)return;fini=true;clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());S.close();S.innerHTML='';resolve(v||null)};
  S.innerHTML=`<div class="scanbox"><video id="vid" playsinline muted></video><div class="viseur"></div>
  <div class="scanbas">${o.titre?`<p class="invtitre">${o.titre}</p>`:''}<p>Place le code-barres du livre (au dos) dans le cadre.</p><div id="scanmsg"${o.ok?' class="ok"':''}>${o.msg||''}</div>
  <input id="isbnman" inputmode="numeric" placeholder="ou tape l'ISBN à la main"><div class="actions" style="margin-top:0"><button id="okman">Valider l'ISBN</button><button id="annul">${o.fin||'Annuler'}</button></div></div></div>`;
  S.showModal();
  S.addEventListener('cancel',()=>fin(null),{once:true});
  S.querySelector('#annul').onclick=()=>fin(null);
  S.querySelector('#okman').onclick=()=>{const v=S.querySelector('#isbnman').value.trim();if(v)fin(v)};
  (async()=>{
    const msg=S.querySelector('#scanmsg'),vid=S.querySelector('#vid');
    if(!navigator.mediaDevices?.getUserMedia){msg.textContent='Caméra indisponible ici : tape l’ISBN ci-dessous.';return}
    try{
      let natif=false;
      if('BarcodeDetector' in window){try{natif=(await BarcodeDetector.getSupportedFormats()).includes('ean_13')}catch(e){}}
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if(fini){stream.getTracks().forEach(t=>t.stop());return}
      vid.srcObject=stream;await vid.play();
      let lireImage;
      if(natif){
        const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a']});
        lireImage=async()=>(await det.detect(vid))[0]?.rawValue;
      }else{
        await chargerZXing();if(fini)return;
        const lecteur=zxLecteur(),cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
        lireImage=async()=>{if(!vid.videoWidth)return;const k=Math.min(1,960/vid.videoWidth);cv.width=Math.round(vid.videoWidth*k);cv.height=Math.round(vid.videoHeight*k);cx.drawImage(vid,0,0,cv.width,cv.height);return zxDecoder(lecteur,cv)};
      }
      let occupe=false;
      timer=setInterval(async()=>{if(occupe||fini)return;occupe=true;try{const v=await lireImage();if(v&&v!==o.ignorer)fin(v)}catch(e){}occupe=false},250);
    }catch(err){msg.textContent='Caméra inaccessible ('+(err&&err.name==='NotAllowedError'?'autorisation refusée':'erreur')+') : tape l’ISBN ci-dessous.'}
  })();
})}
function zxLecteur(){const h=new Map();h.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,[ZXing.BarcodeFormat.EAN_13,ZXing.BarcodeFormat.EAN_8]);h.set(ZXing.DecodeHintType.TRY_HARDER,true);return {l:new ZXing.MultiFormatReader(),h}}
function zxDecoder(r,cv){try{return r.l.decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(cv))),r.h).getText()}catch(e){return undefined}}
/* lit un code-barres sur une photo déjà prise */
async function codeDepuisPhoto(fic){
  try{
    const bmp=await createImageBitmap(fic);
    if('BarcodeDetector' in window){try{const r=(await new BarcodeDetector({formats:['ean_13','ean_8']}).detect(bmp))[0]?.rawValue;if(r)return r}catch(e){}}
    await chargerZXing();const lec=zxLecteur();
    for(const w of [1600,1000,2400]){const k=Math.min(1,w/bmp.width),cv=document.createElement('canvas');cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);const v=zxDecoder(lec,cv);if(v)return v}
  }catch(e){}
  return null;
}
