/* version biblio-v13 */
/* =====================================================================
   Réminiscences : se tester sur les livres lus et les sorties vues.
   - chaque lecteur (Mélanie, Cédric…) a ses thèmes et sa progression ;
   - questions automatiques tirées des fiches (auteur, époque, citation,
     mise en scène, lieu) + cartes écrites à la main ou préparées par Claude ;
   - révisions espacées (boîtes de Leitner) : une carte sue revient de plus
     en plus tard, une carte ratée revient le lendemain.
   La progression est enregistrée dans le journal (kind « memoire »), donc
   synchronisée entre les appareils comme le reste.
   ===================================================================== */
const MEM_INTERVALLES=[0,2,5,10,21,45,90];            /* jours avant de revoir, selon la boîte */
const MEM_SORTIES=[['theatre','Théâtre',['Théâtre']],['cinema','Cinéma',['Cinéma']],['concert','Concert, opéra, danse, comédie musicale',[T_CONCERT]],['musee','Musée',['Musée']],['autre','Autres sorties',['Autre']]];
const MEM_QUESTIONS=[['auteur','Auteurs'],['epoque','Époque (siècle, décennie)'],['citation','Citations'],['scene','Mise en scène et lieux'],['cartes','Nos cartes (écrites ou préparées par Claude)']];
const MEM_DEFAUT={portee:'moi',livres:true,genres:[],theatre:true,cinema:true,concert:true,musee:false,autre:false,auteur:true,epoque:true,citation:true,scene:true,cartes:true,nouvelles:10};
let memQui=null,memSess=null,memColler=null;

function memJour(t=Date.now()){const d=new Date(t);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}
const memMelange=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const memHash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return (h>>>0).toString(36)};
function memLecteurs(){const l=lecteurs();for(const n of ['Mélanie','Cédric'])if(!l.includes(n))l.push(n);return l.sort(fr)}
function memCourant(){const l=memLecteurs();if(!memQui||!l.includes(memQui))memQui=meta.lecteur&&l.includes(meta.lecteur)?meta.lecteur:l[0];return memQui}
/* enregistrement de progression d'un lecteur (créé seulement à la première sauvegarde) */
function memRec(qui){return memoires().find(o=>o.qui===qui)||normaliserJ({kind:'memoire',id:'jmem-'+(norm(qui).replace(/[^a-z0-9]+/g,'-')||'x'),qui})}
function memSauver(r){if(!journal.includes(r))journal.push(r);touchJ(r);sauver()}
const memThemes=r=>({...MEM_DEFAUT,...r.themes});

/* ---------- le corpus : ce que ce lecteur a lu / vu, selon ses thèmes ---------- */
function memCorpus(qui,t){
  const moi=t.portee==='moi';
  const lv=!t.livres?[]:livres.filter(l=>(!moi||l.lectures.some(r=>r.qui===qui)||l.luPar.includes(qui))&&(!t.genres.length||genresDe(l).some(g=>t.genres.includes(g))));
  const types=MEM_SORTIES.filter(([k])=>t[k]).flatMap(x=>x[2]);
  const so=sorties().filter(o=>o.statut==='Vu'&&types.includes(o.type)&&(!moi||!o.avec.length||o.avec.includes(qui)));
  return {lv,so};
}
/* question à choix multiple : il faut au moins 2 mauvaises réponses plausibles */
function memQcm(id,src,q,bon,pool,extra){
  const faux=memMelange([...new Set(pool.filter(x=>x&&norm(x)!==norm(bon)))]).slice(0,3);
  if(faux.length<2)return null;
  return {id,src,q,bon,choix:[bon,...faux],...extra};
}
const memSiecle=y=>{const s=Math.ceil(y/100),R=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII'];return (R[s]||s)+(s===1?'er':'e')+' siècle'};
function memEpoque(y){
  if(y>=1900){const d=Math.floor(y/10)*10;return {bon:'années '+d,pool:[-30,-20,-10,10,20,30].map(k=>d+k).filter(x=>x>=1880&&x<=new Date().getFullYear()).map(x=>'années '+x),q:'décennie'}}
  const s=Math.ceil(y/100);return {bon:memSiecle(y),pool:[-2,-1,1,2].map(k=>(s+k)*100).filter(x=>x>0).map(memSiecle),q:'siècle'}
}
function memCartes(qui,t){
  const {lv,so}=memCorpus(qui,t),out=[];
  const tousAuteurs=[...new Set(livres.map(l=>l.auteur).filter(Boolean))];
  const titresAvecAuteur=livres.filter(l=>l.auteur).map(l=>l.titre+' — '+l.auteur);
  for(const l of lv){
    const src={kind:'livre',id:l.id,titre:l.titre,lib:'Livre'};
    if(t.auteur&&l.auteur){const memeG=livres.filter(x=>x.auteur&&genresDe(x).some(g=>genresDe(l).includes(g))).map(x=>x.auteur);
      const c=memQcm('a:aut:'+l.id,src,`Qui a écrit « ${l.titre} » ?`,l.auteur,memeG.length>8?memeG:tousAuteurs);if(c)out.push(c)}
    const y=parseInt(l.parution);
    if(t.epoque&&y>0&&y<=new Date().getFullYear()){const e=memEpoque(y);const c=memQcm('a:epo:'+l.id,src,`À quelle ${e.q==='siècle'?'époque':'décennie'} a paru « ${l.titre} »${l.auteur?' ('+l.auteur+')':''} ?`,e.bon,e.pool,{info:`Paru en ${y}.`});if(c)out.push(c)}
    if(t.citation)for(const ci of l.citations){const tx=ci.texte.trim();if(tx.length<15||tx.length>500)continue;
      const c=memQcm('a:cit:'+l.id+':'+memHash(tx),src,'De quel livre vient cette citation ?',l.titre+(l.auteur?' — '+l.auteur:''),titresAvecAuteur,{cit:tx});if(c)out.push(c)}
    if(t.cartes)for(const k of l.cartes)out.push({id:'p:'+k.id,src,q:k.q,r:k.r,libre:true,claude:k.src==='claude'});
  }
  for(const o of so){
    const src={kind:'sortie',id:o.id,titre:o.titre,lib:libSortie(o)},meme=sorties().filter(x=>x.type===o.type);
    const quoi={'Théâtre':'la pièce','Cinéma':'le film','Comédie musicale':'la comédie musicale','Opéra':'l’opéra','Concert':'le concert','Musée':'l’exposition'}[o.genreS||o.type]||'le spectacle';
    if(t.auteur&&o.auteur){const q={'Cinéma':`Qui a réalisé « ${o.titre} » ?`,'Musée':`Quel artiste était exposé dans « ${o.titre} » ?`,'Concert':`Qui était à l’affiche de « ${o.titre} » ?`,'Opéra':`Qui a composé « ${o.titre} » ?`,'Danse':`Qui a chorégraphié « ${o.titre} » ?`}[o.genreS||o.type]||(o.type===T_CONCERT&&!o.genreS?`Qui est l’auteur, le compositeur ou l’artiste de « ${o.titre} » ?`:'')||`Qui a écrit ${quoi} « ${o.titre} » ?`;
      const c=memQcm('a:saut:'+o.id,src,q,o.auteur,meme.map(x=>x.auteur).concat(o.type==='Théâtre'?livres.filter(l=>genresDe(l).includes('Théâtre')).map(l=>l.auteur):[]));if(c)out.push(c)}
    if(t.scene&&o.mise){const c=memQcm('a:mise:'+o.id,src,`Qui signait la mise en scène de « ${o.titre} » ?`,o.mise,meme.map(x=>x.mise));out.push(c||{id:'a:mise:'+o.id,src,q:`Qui signait la mise en scène de « ${o.titre} » ?`,r:o.mise,libre:true})}
    if(t.scene&&o.lieu){const c=memQcm('a:lieu:'+o.id,src,`Où as-tu vu ${quoi} « ${o.titre} »${o.date?' ('+dateFr(o.date)+')':''} ?`,o.lieu,sorties().map(x=>x.lieu));if(c)out.push(c)}
    if(t.cartes)for(const k of o.cartes)out.push({id:'p:'+k.id,src,q:k.q,r:k.r,libre:true,claude:k.src==='claude'});
  }
  return out;
}
function memEtat(qui){
  const r=memRec(qui),t=memThemes(r),cartes=memCartes(qui,t),auj=memJour();
  const dues=cartes.filter(c=>r.boites[c.id]&&r.boites[c.id].n<=auj),neuves=cartes.filter(c=>!r.boites[c.id]);
  const sues=cartes.filter(c=>r.boites[c.id]&&r.boites[c.id].b>=4).length;
  let serie=0;const j=new Set(r.jours);let d=j.has(String(auj))?auj:auj-1;while(j.has(String(d))){serie++;d--}
  return {r,t,cartes,dues,neuves,sues,serie};
}

/* ---------- l'onglet ---------- */
function vMemoire(){
  const qui=memCourant(),E=memEtat(qui),{t}=E,n=Math.min(20,E.dues.length)+Math.min(t.nouvelles,E.neuves.length);
  const coche=(k,lib,val)=>`<label class="coche"><input type="checkbox" data-mem="${k}"${val?' checked':''}> ${esc(lib)}</label>`;
  const genresL=[...new Set(livres.flatMap(genresDe))].sort(fr);
  return `<p class="note">Se tester sur ce qu’on a lu et vu, un peu chaque jour : une carte sue revient de plus en plus tard, une carte ratée revient le lendemain.</p>
  <div class="chips">${memLecteurs().map(p=>`<button class="${p===qui?'on':''}" data-a="memqui" data-v="${esc(p)}">${esc(p)}</button>`).join('')}</div>
  <div class="carton memtete">
   <div class="chiffres">
    <div class="chiffre"><b>${E.dues.length}</b><span>à revoir aujourd’hui</span></div>
    <div class="chiffre"><b>${E.neuves.length}</b><span>nouvelle${E.neuves.length>1?'s':''} carte${E.neuves.length>1?'s':''}</span></div>
    <div class="chiffre"><b>${E.sues}</b><span>bien ancrée${E.sues>1?'s':''}</span></div>
    <div class="chiffre"><b>${E.serie}</b><span>jour${E.serie>1?'s':''} d’affilée</span></div>
   </div>
   ${n?`<button class="plein grand" data-a="memgo">Commencer la séance (${n} carte${n>1?'s':''})</button>`:`<p class="note" style="text-align:center">${E.cartes.length?'Rien à revoir aujourd’hui : reviens demain !':'Aucune carte pour l’instant : coche d’autres thèmes ci-dessous, ou note des lectures et des sorties pour '+esc(qui)+'.'}</p>`}
   <p class="note petit" style="text-align:center">${E.cartes.length} carte${E.cartes.length>1?'s':''} au total pour ${esc(qui)} avec ces thèmes.</p>
  </div>
  <details class="carton memthemes"><summary>Les thèmes de ${esc(qui)}</summary>
   <h4>Sur quoi</h4>
   <label class="coche"><input type="radio" name="memportee" data-mem="portee" value="moi"${t.portee==='moi'?' checked':''}> Seulement ce que ${esc(qui)} a lu ou vu</label>
   <label class="coche"><input type="radio" name="memportee" data-mem="portee" value="tout"${t.portee==='tout'?' checked':''}> Toute la bibliothèque et tout le journal</label>
   <h4>Livres</h4>${coche('livres','Les livres',t.livres)}
   <div class="memgenres"${t.livres?'':' hidden'}><p class="note petit">Genres (aucun coché = tous) :</p><div class="coches">${genresL.map(g=>`<label class="coche mini"><input type="checkbox" data-mem="genre" value="${esc(g)}"${t.genres.includes(g)?' checked':''}> ${esc(g)}</label>`).join('')}</div></div>
   <h4>Sorties</h4><div class="coches">${MEM_SORTIES.map(([k,lib])=>coche(k,lib,t[k])).join('')}</div>
   <h4>Types de questions</h4><div class="coches">${MEM_QUESTIONS.map(([k,lib])=>coche(k,lib,t[k])).join('')}</div>
   <h4>Nouvelles cartes par séance</h4><select data-mem="nouvelles">${[5,10,15,20,30].map(x=>`<option${x===t.nouvelles?' selected':''}>${x}</option>`).join('')}</select>
  </details>
  <details class="carton"><summary>Ajouter des cartes</summary>
   <p class="texteaide">Les questions sur les auteurs, les époques, les citations et les mises en scène se fabriquent toutes seules à partir des fiches. Pour aller plus loin (intrigue, personnages, thèmes) :</p>
   <ul class="aide"><li><b>À la main</b> : ouvre la fiche d’un livre ou d’une sortie, rubrique « Cartes de mémoire ».</li>
   <li><b>Avec Claude</b> : sur cette même fiche, « Préparer des cartes avec Claude » copie une consigne ; colle-la dans Claude, puis colle sa réponse dans la fiche.</li>
   <li><b>Plusieurs œuvres d’un coup</b> : colle ici une réponse de Claude au format <code>{"cartes":[{"titre":"…","q":"…","r":"…"}]}</code> ; chaque carte va sur le livre ou la sortie du même titre.</li></ul>
   <textarea id="memimport" rows="4" placeholder='{"cartes":[{"titre":"Les Justes","q":"…","r":"…"}]}'></textarea>
   <div class="boutons"><button class="plein" data-a="memimport">Importer ces cartes</button><button data-a="memconsigne">Copier une consigne pour plusieurs œuvres</button></div>
  </details>`;
}

/* ---------- la séance ---------- */
function memDemarrer(){
  const qui=memCourant(),E=memEtat(qui);
  const rev=E.dues.sort((a,b)=>E.r.boites[a.id].n-E.r.boites[b.id].n).slice(0,20);
  const neu=memMelange(E.neuves).slice(0,E.t.nouvelles);
  memSess={qui,r:E.r,file:memMelange([...rev,...neu]),k:0,ok:0,ko:0,rejoue:new Set(),rep:null};
  if(!memSess.file.length)return;memCarte();
}
function memCarte(){
  const S=memSess;if(!S)return;
  if(S.k>=S.file.length)return memFin();
  const c=S.file[S.k],st=S.r.boites[c.id];
  const tete=`<div class="memprog"><span>${esc(S.qui)} · carte ${S.k+1} / ${S.file.length}</span><span>${st?'boîte '+st.b:'nouvelle'}</span></div><div class="membarre"><i style="width:${Math.round(S.k/S.file.length*100)}%"></i></div>
   <p class="memsrc">${esc(c.src.lib)}${c.cit&&!S.rep?'':` · <i>${esc(c.src.titre)}</i>`}${c.claude?' · carte Claude':''}</p>`;
  let corps;
  if(c.libre){
    corps=`<h2 class="memq">${esc(c.q)}</h2>`+(S.rep?`<div class="memrep">${esc(c.r).replace(/\n/g,'<br>')}</div><div class="boutons memjuge"><button class="plein" data-a="memok">Je savais</button><button data-a="memko">À revoir</button></div>`
      :`<div class="boutons"><button class="plein" data-a="memvoir">Voir la réponse</button></div>`);
  }else{
    if(!S.ordre||S.ordreId!==c.id){S.ordre=memMelange(c.choix);S.ordreId=c.id}
    corps=`<h2 class="memq">${esc(c.q)}</h2>${c.cit?`<blockquote class="memcit">${esc(c.cit)}</blockquote>`:''}<div class="memchoix">${S.ordre.map((x,i)=>{const cl=S.rep?(x===c.bon?' bon':(i===S.rep.i?' faux':'')):'';return `<button class="${cl}" data-a="memchoix" data-i="${i}"${S.rep?' disabled':''}>${esc(x)}</button>`}).join('')}</div>`
      +(S.rep?`<p class="memverdict ${S.rep.juste?'ok':'ko'}">${S.rep.juste?'Exact !':'Non : c’était « '+esc(c.bon)+' ».'}${c.info?' '+esc(c.info):''}</p><div class="boutons"><button class="plein" data-a="memsuite">Suivante</button></div>`:'');
  }
  ouvrir(`<button data-a="fermer">← Arrêter la séance</button>${tete}${corps}<p class="note petit"><button class="lienfiche" data-a="memfiche">Ouvrir la fiche de l’œuvre</button></p>`);
  F_.classList.add('memoire');
}
function memNoter(juste){
  const S=memSess,c=S.file[S.k],auj=memJour(),st=S.r.boites[c.id]||{b:0,n:0,ok:0,ko:0};
  if(!S.rejoue.has(c.id)){ /* on ne note qu'à la première réponse de la séance */
    if(juste){st.b=Math.min(6,st.b+1);st.ok++}else{st.b=1;st.ko++}
    st.n=auj+(juste?MEM_INTERVALLES[st.b]:1);S.r.boites[c.id]=st;
    if(juste)S.ok++;else S.ko++;
  }
  if(!juste&&!S.rejoue.has(c.id)){S.rejoue.add(c.id);S.file.push(c)} /* une carte ratée repasse en fin de séance */
  if(!S.r.jours.includes(String(auj)))S.r.jours.push(String(auj));
  memSauver(S.r);
}
function memFin(){
  const S=memSess;memSess=null;F_.classList.remove('memoire');
  ouvrir(`<div class="entr fin"><h2>Séance terminée</h2><p><b>${S.ok}</b> juste${S.ok>1?'s':''} · <b>${S.ko}</b> à revoir</p><p class="note">Les cartes sues reviendront plus tard ; celles à revoir, dès demain.</p><div class="boutons"><button class="plein" data-a="fermer">Terminer</button></div></div>`);
  afficher();
}

/* ---------- cartes dans les fiches (livre ou sortie) ---------- */
function memObjet(kind,id){return kind==='sortie'?journal.find(o=>o.id===id):livres.find(l=>l.id===id)}
function memToucher(kind,o){if(kind==='sortie')touchJ(o);else touch(o);sauver()}
function memRevoir(kind,id){if(kind==='sortie')voirSortie(id);else voir(id)}
function blocCartes(o,kind){
  if(!Array.isArray(o.cartes))o.cartes=[];
  const k=kind||'livre';
  return `<h3>Cartes de mémoire${o.cartes.length?` <small>(${o.cartes.length})</small>`:''}</h3>
  ${o.cartes.map(c=>`<div class="memcarte"><b>${esc(c.q)}</b><span>${esc(c.r)}</span>${c.src==='claude'?'<small>Claude</small>':''}<button class="x" data-a="memsupcarte" data-k="${k}" data-id="${esc(o.id)}" data-v="${esc(c.id)}" aria-label="Supprimer la carte">✕</button></div>`).join('')}
  <div class="ajcarte"><input id="memq" placeholder="Question (ex. Qui est Roxane ?)"><textarea id="memr" rows="2" placeholder="Réponse"></textarea><button data-a="memajcarte" data-k="${k}" data-id="${esc(o.id)}">＋ Ajouter la carte</button></div>
  <h4 class="sousbloc">Avec l’aide de Claude</h4><div class="boutons"><button data-a="memclaude" data-k="${k}" data-id="${esc(o.id)}">Préparer des cartes avec Claude</button><button data-a="memcoller" data-k="${k}" data-id="${esc(o.id)}">Coller la réponse de Claude</button></div>
  ${memColler===o.id?`<textarea id="memcolle" rows="5" placeholder="Colle ici la réponse de Claude"></textarea><div class="boutons"><button class="plein" data-a="memcolleok" data-k="${k}" data-id="${esc(o.id)}">Ajouter ces cartes</button></div>`:''}`;
}
function memConsigne(o,kind){
  const quoi=kind==='sortie'?`${(o.genreS||(o.type===T_CONCERT?'le spectacle':o.type)).toLowerCase()} « ${o.titre} »${o.auteur?' de '+o.auteur:''}${o.mise?', mise en scène '+o.mise:''}${o.date?', vu le '+dateFr(o.date):''}`:`le livre « ${o.titre} »${o.auteur?' de '+o.auteur:''}${o.parution?' ('+o.parution+')':''}`;
  const moi=kind==='sortie'?[o.avis&&'Mon avis : '+o.avis,o.phrases&&'Phrases marquantes : '+o.phrases]:[o.resume&&'Mon résumé : '+o.resume,o.notes&&'Mes notes : '+o.notes];
  return `Prépare 8 cartes de révision pour m’aider à me souvenir de ${quoi}.
${moi.filter(Boolean).join('\n')}
Varie les questions : intrigue, personnages, thèmes, contexte historique, style, passages célèbres. Une question précise par carte, une réponse courte (une à deux phrases). Ne pose pas de question sur l’auteur ni sur l’année (je les ai déjà).
Réponds uniquement avec ce JSON, sans texte autour :
{"cartes":[{"titre":"${o.titre.replace(/"/g,'\\"')}","q":"…","r":"…"}]}`;
}
const MEM_CONSIGNE_GROUPE=`Prépare des cartes de révision (5 par œuvre) pour m’aider à me souvenir des œuvres suivantes :
- [titre 1]
- [titre 2]
Varie les questions : intrigue, personnages, thèmes, contexte, style. Réponses courtes (une à deux phrases). Pas de question sur l’auteur ni sur l’année.
Réponds uniquement avec ce JSON, sans texte autour, en recopiant exactement chaque titre :
{"cartes":[{"titre":"…","q":"…","r":"…"}]}`;
async function memCopier(txt){
  try{await navigator.clipboard.writeText(txt);alert('Consigne copiée. Colle-la dans Claude, puis reviens coller sa réponse ici.');}
  catch{prompt('Copie cette consigne, puis colle-la dans Claude :',txt)}
}
/* lit une réponse de Claude : JSON {"cartes":[…]} ou [...], même entouré de texte ou de ```json */
function memLire(txt){
  const s=String(txt||''),a=s.indexOf('{'),b=s.indexOf('[');let j=null;
  for(const deb of [a,b].filter(x=>x>=0).sort((x,y)=>x-y)){const fin=s.lastIndexOf(s[deb]==='{'?'}':']');if(fin>deb){try{j=JSON.parse(s.slice(deb,fin+1));break}catch{}}}
  const arr=Array.isArray(j)?j:(j&&Array.isArray(j.cartes)?j.cartes:[]);
  return arr.filter(c=>c&&(c.q||c.question)&&(c.r||c.reponse||c.réponse)).map(c=>({titre:String(c.titre||'').trim(),q:String(c.q||c.question).trim(),r:String(c.r||c.reponse||c.réponse).trim(),src:'claude'}));
}
function memAjouter(o,cs){let n=0;for(const c of cs){if(o.cartes.some(x=>norm(x.q)===norm(c.q)))continue;o.cartes.push(normCartes([c])[0]);n++}return n}

/* ---------- actions (appelées par le gestionnaire de clics d'app.js) ---------- */
async function memAction(a,ds){
  const {k,id,v,i}=ds;
  switch(a){
    case 'memqui':memQui=v;afficher();break;
    case 'memgo':memDemarrer();break;
    case 'memvoir':memSess.rep={};memCarte();break;
    case 'memok':case 'memko':memNoter(a==='memok');memSess.rep=null;memSess.k++;memCarte();break;
    case 'memchoix':{const c=memSess.file[memSess.k],juste=memSess.ordre[+i]===c.bon;memSess.rep={i:+i,juste};memNoter(juste);memCarte();break}
    case 'memsuite':memSess.rep=null;memSess.k++;memCarte();break;
    case 'memfiche':{const c=memSess&&memSess.file[memSess.k];if(c){memSess=null;F_.classList.remove('memoire');memRevoir(c.src.kind,c.src.id)}break}
    case 'memajcarte':{const o=memObjet(k,id),q=$('#memq').value.trim(),r=$('#memr').value.trim();if(!q||!r){alert('Écris la question et la réponse.');break}
      memAjouter(o,[{q,r,src:'moi'}]);memToucher(k,o);memRevoir(k,id);setTimeout(()=>{const x=$('#memq');if(x){x.scrollIntoView({block:'center'});x.focus()}},50);break}
    case 'memsupcarte':{const o=memObjet(k,id);if(!confirm('Supprimer cette carte ?'))break;o.cartes=o.cartes.filter(c=>c.id!==v);memToucher(k,o);memRevoir(k,id);break}
    case 'memclaude':{const o=memObjet(k,id);await memCopier(memConsigne(o,k));memColler=id;memRevoir(k,id);break}
    case 'memcoller':memColler=memColler===id?null:id;memRevoir(k,id);setTimeout(()=>{const x=$('#memcolle');if(x){x.scrollIntoView({block:'center'});x.focus()}},50);break;
    case 'memcolleok':{const o=memObjet(k,id),cs=memLire($('#memcolle').value);if(!cs.length){alert('Je ne reconnais pas de cartes dans ce texte. Vérifie que tu as collé toute la réponse de Claude (le bloc qui commence par {"cartes").');break}
      const n=memAjouter(o,cs);memColler=null;memToucher(k,o);memRevoir(k,id);alert(n+' carte(s) ajoutée(s)'+(cs.length>n?` (${cs.length-n} déjà présente(s))`:'')+'.');break}
    case 'memimport':{const cs=memLire($('#memimport').value);if(!cs.length){alert('Je ne reconnais pas de cartes dans ce texte.');break}
      let n=0;const perdus=new Set();
      for(const c of cs){const o=livres.find(l=>norm(l.titre)===norm(c.titre))||sorties().find(s=>norm(s.titre)===norm(c.titre));
        if(!o){perdus.add(c.titre||'(sans titre)');continue}const kk=o.kind==='sortie'?'sortie':'livre';if(memAjouter(o,[c])){n++;if(kk==='sortie')touchJ(o);else touch(o)}}
      sauver();afficher();alert(n+' carte(s) ajoutée(s).'+(perdus.size?`\n\nTitre(s) introuvable(s) dans vos fiches : ${[...perdus].join(', ')}. Corrige le titre dans la réponse de Claude pour qu’il soit identique à la fiche.`:''));break}
    case 'memconsigne':await memCopier(MEM_CONSIGNE_GROUPE);break;
    case 'memcarnet':{const o=livres.find(l=>l.id===id),c=o&&o.citations[+i];if(!c)break;c.carnet=c.carnet===false;touch(o);sauver();voir(id);break}
  }
}
function memChange(el){
  const qui=memCourant(),r=memRec(qui),t=memThemes(r),k=el.dataset.mem;
  if(k==='portee')t.portee=el.value;
  else if(k==='genre'){const s=new Set(t.genres);el.checked?s.add(el.value):s.delete(el.value);t.genres=[...s]}
  else if(k==='nouvelles')t.nouvelles=+el.value||10;
  else t[k]=el.checked;
  r.themes=t;memSauver(r);
  afficher();const d=$('.memthemes');if(d)d.open=true;
}
