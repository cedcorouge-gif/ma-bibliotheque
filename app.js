/* version biblio-v13 */
'use strict';
/* ============ Navigation ============ */
const VUES=[['accueil','Accueil'],['tous','Livres'],['lectures','Lectures'],['coeurs','Coups de cœur'],['citations','Citations'],['journal','Journal culturel'],['memoire','Réminiscences'],['completer','À compléter']];
let vue=lire(CLE+'.vue','accueil');if(vue==='genres'||vue==='envies')vue='tous';if(!VUES.some(v=>v[0]===vue))vue='accueil';
let modeLivres=lire(CLE+'.modelivres','tableau')==='genre'?'genre':'tableau';
let F={poss:'Tous',genre:'',statut:'',etagere:'',sans:false},lim={},anneeGraph=new Date().getFullYear(),dash={poss:P_AI,genre:'',auteur:''},plusTard=false,dernier=null;
const PAS=120;
const rechercher=liste=>{const mots=norm($('#q').value).split(' ').filter(Boolean);if(!mots.length)return liste;const t=index().texte;return liste.filter(l=>mots.every(m=>t.get(l.id).includes(m)))};
const badge=l=>(l.possession===P_AI?'<span class="poss ai">✔ Je l’ai</span>':l.possession===P_VEUX?'<span class="poss veux">☆ Je le veux</span>':'<span class="poss emp">↔ Emprunté</span>')+(l.exemplaires>1?` <span class="pill">×${l.exemplaires}</span>`:'');
const dateFr=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?d.split('-').reverse().join('/'):'';
const couleur=l=>COULEURS[hasard(l.titre+l.auteur)%8];
const paginer=(items,key,rendu)=>{const n=lim[key]||PAS;return items.slice(0,n).map(rendu).join('')+(items.length>n?`<button class="plus" data-a="plus" data-k="${key}">Afficher la suite (${items.length-n})</button>`:'')};
const vide=(t,s)=>`<div class="vide"><b>${t}</b>${s}</div>`;
const chips=(liste,actif,attr)=>`<div class="chips">${liste.map(([v,t])=>`<button class="${v===actif?'on':''}" data-${attr}="${esc(v)}">${esc(t??v)}</button>`).join('')}</div>`;
const sel=(id,vals,actif,tous)=>`<select id="${id}"><option value="">${tous}</option>${vals.map(v=>`<option ${v===actif?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
const genresUtilises=()=>[...new Set([...GENRES,...livres.flatMap(genresDe)])];

/* ============ Bandeau de livres ============ */
function bandeau(){
  const src=couvs['__bandeau']||'bandeau.jpg';
  $('#bandeau').innerHTML=`<div class="photo" style="background-image:url('${src}')"></div>`;
}

/* ============ Rendu principal ============ */
function afficher(){
  const n=possedes().length;
  $('#compte').textContent=n+' livre'+(n>1?'s':'');
  const ong=$('#onglets'),gx=ong.scrollLeft;
  ong.innerHTML=VUES.map(([id,t])=>`<button class="${id===vue||(id==='accueil'&&vue==='recherche')?'on':''}" data-vue="${id}">${t}</button>`).join('');
  const f={accueil:vAccueil,recherche:vLibrairie,tous:vTous,lectures:vLectures,coeurs:vCoeurs,citations:vCitations,memoire:vMemoire,journal:vJournal,completer:vCompleter}[vue];
  const sc=scrollY;$('#vue').innerHTML=f();majSync();
  ong.scrollLeft=gx;const act=ong.querySelector('.on');if(act){const r=act.offsetLeft,w=act.offsetWidth;if(r<ong.scrollLeft||r+w>ong.scrollLeft+ong.clientWidth)ong.scrollLeft=r-(ong.clientWidth-w)/2}
  if(vue!=='accueil'&&vue!=='recherche'&&vue!=='journal'&&!livres.length)$('#vue').innerHTML=vide('Ta bibliothèque est vide','Va dans <b style="display:inline">Accueil</b> pour importer ton fichier, ou ajoute un premier livre.');
  scrollTo(0,sc);
}
/* changement d'onglet : l'en-tête reste à sa place et l'onglet actif reste visible */
function allerVue(vn){
  vue=vn;ecrire(CLE+'.vue',vn);if(vn==='accueil')$('#q').value='';
  F={poss:'Tous',genre:'',statut:'',etagere:'',sans:false};lim={};
  const haut=$('#bandeau').offsetHeight,y=Math.min(scrollY,haut);
  afficher();scrollTo(0,y);
}
function majSync(){
  const e={ok:'Synchronisé',attente:'Synchro en cours…',hors:'Hors ligne',login:'Code d’accès',local:'Non synchronisé',erreur:'Erreur de base'}[etatSync]||'';
  const b=$('#sync');if(b){b.textContent=e;b.title=meta.dernierSync?'Dernière synchro : '+new Date(meta.dernierSync).toLocaleString('fr-FR'):''}
}

/* ---- Liste (résultats de recherche, envies) ---- */
function ligneLib(l){
  const ct=contient(l),dd=contenuDans(l);
  return `<button class="lib" data-id="${esc(l.id)}"><b>${esc(l.titre)}</b>${l.coeur?' ♥':''}${l.note!==''?` <span class="pill">${esc(l.note)}/10</span>`:''}<div class="a">${esc(l.auteur)}${l.parution!==''?' · '+esc(l.parution):''}</div>
  <div class="m">${badge(l)}${genresDe(l).map(g=>`<span class="pill">${esc(g)}</span>`).join('')}</div>
  ${dd.length?`<small>Dans : ${esc(dd.map(x=>x.titre).join(', '))}</small>`:''}${ct.length?`<small>Contient ${ct.length} œuvres : ${esc(ct.slice(0,4).map(x=>x.titre).join(', '))}${ct.length>4?'…':''}</small>`:''}</button>`;
}
/* résultats de la recherche « est-ce que je l’ai ? » : affichés quand on tape dans la barre depuis l’accueil */
function vLibrairie(){
  const items=rechercher(livres).filter(l=>F.poss==='Tous'||l.possession===F.poss).sort(parTitre);
  return chips([['Tous','Tous'],...POSS.map(p=>[p,p])],F.poss,'poss')+
    (items.length?paginer(items,'lib',ligneLib):vide('Pas sur tes étagères',livres.length?'Aucun livre ne correspond. Vérifie l’orthographe ou le filtre.':''));
}
/* ---- Tous (tableau) ---- */
const COLS=[['Titre',l=>l.titre],['Auteur',l=>l.auteur],['Genre',l=>l.genre],['♥',l=>l.coeur?'♥':''],['Note',l=>l.note],['Parution',l=>l.parution],['Possession',l=>l.possession],['Statut',l=>l.statut],['Lu par',l=>l.luPar.join(', ')],['Lu le',l=>dateFr(l.luLe)],['Série',l=>l.serie],['Tome',l=>l.tome],['Éditeur',l=>l.editeur],['Langue',l=>l.langue],['Format',l=>l.format],['Étagère',l=>l.etagere],['Prêté à',l=>l.pretea],['Pages',l=>l.pages],['Ex.',l=>l.exemplaires>1?l.exemplaires:'']];
function vTous(){
  const items=rechercher(livres).filter(l=>(F.poss==='Tous'||l.possession===F.poss)&&(!F.genre||genresDe(l).includes(F.genre))).sort(parAuteur);
  const bascule=`<div class="bascule" role="group" aria-label="Affichage">${[['tableau','Tableau'],['genre','Par genre']].map(([v,t])=>`<button class="${modeLivres===v?'on':''}" aria-pressed="${modeLivres===v}" data-a="modelivres" data-v="${v}">${t}</button>`).join('')}</div>`;
  const tete=`<div class="barre">${chips([['Tous','Tous'],...POSS.map(p=>[p,p])],F.poss,'poss')}${bascule}</div><div class="reglages">${sel('selGenre',genresUtilises(),F.genre,'Tous les genres')}</div>`;
  const compte=`${items.length} livre${items.length>1?'s':''}. `;
  if(!items.length)return tete+(F.poss===P_VEUX&&!livres.some(l=>l.possession===P_VEUX)?vide('Liste d’envies vide','Passe une fiche en « Je le veux » ou scanne un livre en librairie, puis choisis « Aux envies ».'):vide('Aucun livre','Change le filtre ou la recherche.'));
  return tete+(modeLivres==='genre'?`<p class="note">${compte}Un livre de plusieurs genres apparaît dans chacun.</p>`+parGenre(items):`<p class="note">${compte}Touche une ligne pour ouvrir la fiche.</p>`+tableauLivres(items));
}
function tableauLivres(items){
  const n=lim.tous||PAS;
  return `<div class="tabwrap"><table><thead><tr>${COLS.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${items.slice(0,n).map(l=>`<tr class="cl" data-id="${esc(l.id)}">${COLS.map(c=>`<td>${esc(c[1](l))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`+(items.length>n?`<button class="plus" data-a="plus" data-k="tous">Afficher la suite (${items.length-n})</button>`:'');
}
function parGenre(items){
  const m={};
  for(const l of items){const g=genresDe(l);(g.length?g:['Sans genre']).forEach(x=>{if(!F.genre||x===F.genre)(m[x]||=[]).push(l)})}
  return `<div class="kanban">${Object.entries(m).sort((a,b)=>b[1].length-a[1].length).map(([g,x])=>colonne(g,x,'g'+g)).join('')}</div>`;
}
/* ---- galeries ---- */
function carteCouv(l){
  const c=couvs[l.id];
  return `<button class="couv" data-id="${esc(l.id)}" title="${esc(l.titre)}" style="background:${couleur(l)}">${c?`<img src="${esc(c)}" alt="${esc(l.titre)}" onerror="this.remove()">`:`<span class="fauxcouv"><b>${esc(l.titre)}</b><small>${esc(l.auteur)}</small></span>`}${l.coeur?'<span class="badge">♥</span>':''}${l.note!==''?`<span class="noteb">${esc(l.note)}</span>`:''}</button>`;
}
const galerie=(items,key)=>{const n=lim[key]||PAS;return `<div class="galerie">${items.slice(0,n).map(carteCouv).join('')}</div>`+(items.length>n?`<button class="plus" data-a="plus" data-k="${key}">Afficher la suite (${items.length-n})</button>`:'')};
/* ---- Carnet de citations ---- */
let citG='';
function vCitations(){
  const mots=norm($('#q').value).split(' ').filter(Boolean);
  const toutes=livres.flatMap(l=>l.citations.map((c,i)=>({l,c,i})));
  if(!toutes.length)return vide('Ton carnet de citations est vide','Ouvre la fiche d’un livre, rubrique « Citations favorites » : écris la phrase. Elle apparaîtra ici.');
  const carnet=toutes.filter(x=>x.c.carnet!==false),cachees=toutes.length-carnet.length;
  const gP=l=>genresDe(l)[0]||'Sans genre';
  const items=carnet.filter(({l,c})=>{const t=norm(c.texte+' '+l.titre+' '+l.auteur);return mots.every(m=>t.includes(m))})
    .sort((a,b)=>parAuteur(a.l,b.l)||parTitre(a.l,b.l)||a.i-b.i);
  const parG={};for(const x of items)(parG[gP(x.l)]=parG[gP(x.l)]||[]).push(x);
  const gs=Object.keys(parG).sort((a,b)=>a==='Sans genre'?1:b==='Sans genre'?-1:fr(a,b));
  if(citG&&!parG[citG])citG='';
  const carte=({l,c})=>`<button class="citation" data-id="${esc(l.id)}"><span class="txt">${esc(c.texte)}</span><span class="src">${esc(l.auteur)||'Auteur inconnu'}, <i>${esc(l.titre)}</i>${c.page?', p. '+esc(c.page):''}</span></button>`;
  const entete=`<p class="note">${carnet.length} citation${carnet.length>1?'s':''} au carnet, tirée${carnet.length>1?'s':''} de ${new Set(carnet.map(x=>x.l.id)).size} livre(s), classée${carnet.length>1?'s':''} par genre.${cachees?` ${cachees} autre${cachees>1?'s':''} reste${cachees>1?'nt':''} seulement dans ${cachees>1?'leur':'sa'} fiche (bouton « ★ Dans l’onglet Citations » sur la fiche du livre).`:''} La recherche en haut cherche dans le texte, le titre et l’auteur.</p>`;
  if(!items.length)return entete+vide('Aucune citation trouvée',mots.length?'Change les mots de la recherche.':'Aucune citation n’est au carnet.');
  const chipsG=`<div class="chips">${[['','Tous les genres ('+items.length+')'],...gs.map(g=>[g,g+' ('+parG[g].length+')'])].map(([v,t])=>`<button class="${v===citG?'on':''}" data-a="citgenre" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
  if(citG||mots.length){const l=citG?parG[citG]:items,n=lim.cit||PAS;
    return entete+chipsG+`<div class="carnet">${l.slice(0,n).map(carte).join('')}</div>`+(l.length>n?`<button class="plus" data-a="plus" data-k="cit">Afficher la suite (${l.length-n})</button>`:'')}
  return entete+chipsG+gs.map(g=>`<details class="citgenre"${gs.length===1?' open':''}><summary>${esc(g)} <small>(${parG[g].length})</small></summary><div class="carnet">${parG[g].map(carte).join('')}</div></details>`).join('');
}
function vCoeurs(){
  const parNote=(a,b)=>(b.note===''?-1:+b.note)-(a.note===''?-1:+a.note);
  const items=rechercher(livres.filter(l=>l.coeur)).sort((a,b)=>parNote(a,b)||parTitre(a,b));
  const sj=filtreJ(sorties().filter(o=>o.coeur)).sort((a,b)=>parNote(a,b)||String(b.date).localeCompare(String(a.date)));
  if(!items.length&&!sj.length)return vide('Pas encore de coup de cœur','Ouvre une fiche (livre ou sortie du journal culturel), modifie-la et coche « Coup de cœur ».');
  const blocs=[['livres','Livres',items.length,()=>galerie(items,'coeurs')],...TYPES_SORTIE.map((t,i)=>{const l=sj.filter(o=>o.type===t);return ['s'+i,COURT_TYPE[t],l.length,()=>`<div class="jgrille">${l.map(carteSortie).join('')}</div>`]})].filter(b=>b[2]);
  return `<div class="chips">${blocs.map(([k,t,n])=>`<button data-a="ancre" data-v="coeur-${k}">${esc(t)} <small>${n}</small></button>`).join('')}</div><p class="note">De la meilleure note à la moins bonne.</p>`
   +blocs.map(([k,t,n,f])=>`<section class="theme" id="coeur-${k}"><div class="titrevue"><span>${esc(t)}</span><span>${n}</span></div>${f()}</section>`).join('');
}
/* ---- kanban ---- */
function colonne(titre,items,key){
  const n=lim[key]||30;
  return `<div class="col"><h4><span>${esc(titre)}</span><span>${items.length}</span></h4>${items.slice(0,n).map(l=>`<button class="carte" data-id="${esc(l.id)}">${esc(l.titre)}<small>${esc(l.auteur)}${l.luPar.length?' · '+esc(l.luPar.join(', ')):''}${l.luLe?' · '+dateFr(l.luLe):''}${l.lectures.length>1?' · lu '+l.lectures.length+' fois':''}</small></button>`).join('')}${items.length>n?`<button class="plus" data-a="plus" data-k="${esc(key)}" data-pas="30">+ ${items.length-n} autres</button>`:''}</div>`;
}
function vLectures(){
  const base=rechercher(livres).sort(parAuteur);
  const cols=['À lire','En cours','Lu','Abandonné'].map(st=>colonne(st,base.filter(l=>l.statut===st),'k'+st));
  return `<p class="note ecranmobile">Fais glisser les colonnes vers la gauche pour voir « Abandonné ».</p><div class="kanban trois quatre">${cols.join('')}</div>`;
}
const aComp=l=>l.aCompleter||!l.auteur;
function vCompleter(){
  const tout=livres.filter(aComp),base=rechercher(livres),m=new Map();
  for(const l of livres){const k=cle(l);if(!m.has(k))m.set(k,[]);m.get(k).push(l)}
  const doubles=[...m.values()].filter(a=>a.length>1).flat().filter(l=>base.includes(l));
  const bloc=(t,items,key)=>`<div class="titrevue"><span>${t}</span><span>${items.length}</span></div>`+(items.length?paginer(items.sort(parTitre),key,l=>`<button class="lib" data-edit="1" data-id="${esc(l.id)}"><b>${esc(l.titre)}</b><div class="a">${esc(l.auteur)||'<i>auteur manquant</i>'}</div></button>`):'<p class="note">Rien à signaler ✔</p>');
  return `<div class="intro"><b>À quoi sert cet onglet ?</b> C’est l’entretien de ta bibliothèque : il réunit tout ce qui manque ou semble incorrect. Touche un livre pour ouvrir directement son formulaire ; rien ne change tant que tu n’as pas enregistré. Les boutons ci-dessous cherchent en ligne l’auteur, l’éditeur, les pages, le résumé, l’ISBN et la couverture, <b>sans jamais écraser</b> ce que tu as déjà rempli.</div>
  <div class="actions" style="margin-top:0"><button class="plein" data-a="enrichir"${tout.length?'':' disabled'}>Compléter les ${tout.length} fiches incomplètes</button><button data-a="enrichirtout">Compléter toute la bibliothèque</button></div><div id="progres" class="note"></div>
  <div class="intro" style="margin-top:12px"><b>Mode inventaire</b> : prends tes livres un par un et scanne leur code-barres. L’appli retrouve la fiche correspondante et lui associe son ISBN (et complète éditeur, pages, couverture). Ensuite, chaque livre est reconnu instantanément au scan en librairie. <b>${sansIsbn().length}</b> livres possédés n’ont pas encore d’ISBN.<div class="actions"><button class="plein" data-a="inventaire">Lancer l’inventaire</button></div></div>`+
  bloc('Fiches incomplètes (marquées « À compléter » ou sans auteur)',base.filter(aComp),'comp')+
  bloc('Sans genre',base.filter(l=>!genresDe(l).length),'mg')+
  bloc('Lus ou en cours, sans lecteur',base.filter(l=>(l.statut==='Lu'&&(!l.lectures.length||l.lectures.some(r=>!r.qui)))||(l.statut==='En cours'&&!l.encours.length)),'ml')+
  bloc('Doublons probables (même titre et même auteur)',doubles,'md')+
  bloc('Sans année de première parution',base.filter(l=>l.parution===''),'ma');
}

/* ============ Tableau de bord ============ */
const lecteurs=()=>[...new Set([...livres.flatMap(l=>[...l.luPar,...l.lectures.map(r=>r.qui),...l.encours]),meta.lecteur].filter(Boolean))].sort(fr);
const coul=i=>`var(--s${(i%8)+1})`;
const pasAxe=m=>m<=5?1:m<=10?2:m<=25?5:m<=60?10:Math.ceil(m/5/10)*10;
function graphEmpile(cats,series,etiquettes){
  const W=330,H=170,gl=26,gb=20,gt=10,gr=4,ph=H-gb-gt;
  const tot=cats.map((_,i)=>series.reduce((a,s)=>a+s.v[i],0)),max=Math.max(1,...tot),pas=pasAxe(max),top=Math.ceil(max/pas)*pas;
  const bw=(W-gl-gr)/cats.length,bar=Math.min(bw*.64,34),y=v=>gt+ph-v/top*ph;
  let s=`<svg class="graph" viewBox="0 0 ${W} ${H}" role="img">`;
  for(let v=0;v<=top;v+=pas)s+=`<line x1="${gl}" x2="${W-gr}" y1="${y(v)}" y2="${y(v)}" stroke="#d9cdb0" stroke-width="${v?0.6:1.2}"/><text x="${gl-4}" y="${y(v)+3}" font-size="9" text-anchor="end">${v}</text>`;
  cats.forEach((c,i)=>{
    const x=gl+bw*i+(bw-bar)/2;let acc=0;
    series.forEach((se,k)=>{const v=se.v[i];if(!v)return;const y0=y(acc),y1=y(acc+v);s+=`<rect x="${x}" y="${y1+1}" width="${bar}" height="${Math.max(1,y0-y1-2)}" rx="2.5" fill="${coul(se.k)}"/>`;acc+=v});
    if(tot[i])s+=`<text x="${x+bar/2}" y="${y(tot[i])-3}" font-size="9" text-anchor="middle">${tot[i]}</text>`;
    if(cats.length<=12||i%2===0)s+=`<text x="${x+bar/2}" y="${H-6}" font-size="9" text-anchor="middle">${esc(c)}</text>`;
    s+=`<rect x="${gl+bw*i}" y="${gt}" width="${bw}" height="${ph}" fill="transparent" data-tip="${esc(etiquettes?etiquettes[i]:c)} : ${series.map(se=>se.nom+' '+se.v[i]).join(' · ')}"/>`;
  });
  return s+'</svg>';
}
const legende=ser=>`<div class="legende">${ser.map(se=>`<span><i style="background:${coul(se.k)}"></i>${esc(se.nom)}</span>`).join('')}</div>`;
function vAccueil(){
  dash.poss=P_AI;const an=new Date().getFullYear(),lec=lecteurs();
  const base=livres.filter(l=>l.possession===dash.poss&&(dash.poss!==P_AI||!l.dans.length)&&(!dash.genre||genresDe(l).includes(dash.genre))&&(!dash.auteur||norm(l.auteur).includes(norm(dash.auteur))));
  const ex=base.reduce((a,l)=>a+l.exemplaires,0);
  /* statistiques fondées sur les lectures : un livre relu, ou lu par deux personnes, compte pour chaque lecture */
  const R=toutesLectures(),coeurs=livres.filter(l=>l.coeur);
  const luAn=R.filter(r=>anneeL(r)===an);
  const mois=['J','F','M','A','M','J','J','A','S','O','N','D'],moisLong=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  const serMois=lec.map((n,k)=>({nom:n,k,v:mois.map((_,m)=>R.filter(r=>anneeL(r)===anneeGraph&&moisL(r)===m+1&&r.qui===n).length)}));
  const sansLecteur=mois.map((_,m)=>R.filter(r=>anneeL(r)===anneeGraph&&moisL(r)===m+1&&!r.qui).length);
  if(sansLecteur.some(Boolean))serMois.push({nom:'Sans lecteur',k:7,v:sansLecteur});
  const totPers=lec.map(n=>({n,an:luAn.filter(r=>r.qui===n).length,tout:R.filter(r=>r.qui===n).length}));
  const maxP=Math.max(1,...totPers.flatMap(p=>[p.an,p.tout]));
  const barres=(cle)=>totPers.map((p,i)=>`<div style="display:flex;align-items:center;gap:8px;margin:5px 0"><span style="width:76px;font-size:14px;overflow:hidden;text-overflow:ellipsis">${esc(p.n)}</span><span style="flex:1;background:#ebe1c8;border-radius:2px;height:16px" data-tip="${esc(p.n)} : ${p[cle]}"><span style="display:block;height:100%;width:${p[cle]/maxP*100}%;background:${coul(i)};border-radius:2px;min-width:${p[cle]?3:0}px"></span></span><b style="width:30px;text-align:right">${p[cle]}</b></div>`).join('');
  /* genres des livres possédés */
  const cg={};for(const l of possedes())(genresDe(l).length?genresDe(l):['Sans genre']).forEach(g=>cg[g]=(cg[g]||0)+1);
  let parts=Object.entries(cg).sort((a,b)=>b[1]-a[1]).map(([nom,n])=>({nom,n}));
  const bilanHtml=bilan(R);
  const auteursHtml=statAuteurs();
  /* une ligne par livre et par date (si deux personnes l'ont fini le même jour, une seule ligne) */
  const grouper=rs=>{const m=new Map();for(const r of rs){const k=r.l.id+'|'+r.date;if(!m.has(k))m.set(k,{l:r.l,date:r.date,qui:[]});if(r.qui)m.get(k).qui.push(r.qui)}return [...m.values()]};
  const lusAn=grouper(R.filter(r=>anneeL(r)===anneeGraph)).sort((a,b)=>b.date.localeCompare(a.date));
  const ligneLu=g=>`<button class="lib" data-id="${esc(g.l.id)}"><b>${esc(g.l.titre)}</b><div class="a">${esc(g.l.auteur)||'auteur non renseigné'}</div><div class="qui">${g.qui.length?'Lu par '+esc(g.qui.join(', ')):'<i>lecteur non renseigné</i>'}${g.date?' · '+dateFr(g.date):''}${g.l.lectures.length>1?' · lu '+g.l.lectures.length+' fois':''}</div></button>`;
  let listeLus='',moisCourant=-1;
  for(const g of lusAn){const m=moisL(g)-1;if(m!==moisCourant){moisCourant=m;listeLus+=`<div class="mois">${moisLong[m]}</div>`}listeLus+=ligneLu(g)}
  const lusSansDate=grouper(R.filter(r=>!r.date)),enCours=livres.filter(l=>l.encours.length||l.statut==='En cours');
  const auteurs=[...new Set(livres.map(l=>l.auteur).filter(Boolean))].sort(fr);
  const aide=!lec.length?`<p class="note">Pour voir les statistiques de lecture : ouvre une fiche, puis « Marquer comme lu » (qui l’a lu, et quand).</p>`:'';
  const sauvTxt=enLigne()?`<div class="sauv">${etatSync==='ok'?'Synchronisé avec la base en ligne ('+new Date(meta.dernierSync).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+').':etatSync==='login'?'Pas connecté : entre le code d’accès (bouton « Code d’accès » en haut).':'Les modifications partiront dès que la connexion revient.'}</div>`:`<div class="sauv">Mode local : les livres ne sont que sur ce téléphone. ${meta.sauvDate?'Dernière sauvegarde : '+new Date(meta.sauvDate).toLocaleDateString('fr-FR'):'Jamais sauvegardé'}</div>`;
  return banniere()+`
  <div class="tuiles">
   <div class="tuile large"><div class="n">${base.length}</div><div class="t">${dash.poss===P_AI?'livres possédés (hors œuvres rangées dans un coffret)':dash.poss===P_VEUX?'livres que je veux':'livres empruntés'}${ex>base.length?` · ${ex} exemplaires`:''}</div>
    <div class="chips"><button class="on" data-a="livresposs" data-v="${P_AI}">✔ Je l’ai</button><button data-a="livresposs" data-v="${P_VEUX}">☆ Je le veux ›</button></div>
    <div class="reglages">${sel('dGenre',genresUtilises(),dash.genre,'Tous les genres')}<input id="dAuteur" list="auteurs" placeholder="Un auteur…" value="${esc(dash.auteur)}"><datalist id="auteurs">${auteurs.map(a=>`<option value="${esc(a)}">`).join('')}</datalist></div></div>
   <div class="tuile"><div class="n">${luAn.length}</div><div class="t">lus en ${an}</div></div>
   <button class="tuile cliquable" data-vue="coeurs"><div class="n">${coeurs.length+journal.filter(o=>o.kind==='sortie'&&o.coeur).length}</div><div class="t">coups de cœur ♥ ›</div></button>
  </div>${aide}
  ${bilanHtml}
  ${enCours.length?`<div class="carton lus"><h3>En cours de lecture (${enCours.length})</h3>${enCours.map(l=>`<button class="lib" data-id="${esc(l.id)}"><b>${esc(l.titre)}</b><div class="a">${esc(l.auteur)}</div><div class="qui">${l.encours.length?'En cours : '+esc(l.encours.join(', ')):'<i>lecteur non renseigné</i>'}</div></button>`).join('')}</div>`:''}
  <div class="carton lus"><h3>Livres lus en ${anneeGraph} (${lusAn.length})</h3>${lusAn.length?(lusAn.length>6?`<details class="deroule"><summary>Voir les ${lusAn.length} livres</summary>${listeLus}</details>`:listeLus):'<p class="note">Aucun livre lu cette année-là. Change d’année avec ◀ ▶ dans le bilan.</p>'}${lusSansDate.length?`<div class="mois">Lus, sans date (${lusSansDate.length})</div>${lusSansDate.map(ligneLu).join('')}`:''}</div>
  <div class="carton"><h3>Livres lus par mois</h3><div class="nav"><button data-a="annee" data-d="-1" aria-label="Année précédente">◀</button><b>${anneeGraph}</b><button data-a="annee" data-d="1" aria-label="Année suivante">▶</button></div>${graphEmpile(mois,serMois,moisLong)}${legende(serMois)}</div>
  <div class="carton"><h3>Lectures par personne</h3>${lec.length?`<b style="font-size:14px">Cette année (${an})</b>${barres('an')}<b style="font-size:14px;display:block;margin-top:10px">Depuis le début</b>${barres('tout')}`:'<p class="note">Aucun lecteur renseigné.</p>'}</div>
  <div class="carton genres"><h3>Livres possédés par genre</h3>${parts.length?`<p class="note">${possedes().length} livres possédés. Un livre de plusieurs genres compte dans chacun. Touche un genre pour voir ses livres.</p><table class="tauteurs"><thead><tr><th>Genre</th><th>Livres</th></tr></thead><tbody>${parts.map(p=>`<tr><td><button class="nomaut" data-a="genre" data-v="${esc(p.nom)}">${esc(p.nom)}</button></td><td><span class="jauge"><i style="width:${p.n/parts[0].n*100}%"></i></span>${p.n}</td></tr>`).join('')}</tbody></table>`:'<p class="note">Rien à afficher.</p>'}</div>
  ${auteursHtml}
  <details class="mode"><summary>Mode d’emploi</summary>
  <h4>Au quotidien</h4><ul>
   <li><b>Chercher un livre (« est-ce que je l’ai ? ») :</b> tape dans la barre de recherche en haut (titre, auteur, ou œuvre d’un coffret) : les résultats s’affichent aussitôt. Le bouton à droite de la barre scanne un code-barres avec l’appareil photo.</li>
   <li><b>Ajouter un livre :</b> bouton « Ajouter un livre » (à la main, par scan ISBN, ou en photographiant le code-barres). Pour des tranches de livres : envoie la photo à Claude, qui prépare un fichier à importer ici.</li>
   <li><b>Onglet Livres :</b> « Tableau » ou « Par genre », avec les mêmes filtres. Ta liste d’envies est sous « Je le veux ».</li>
   <li><b>Lecture :</b> ouvre la fiche, puis « En cours de lecture » ou « Marquer comme lu » : on choisit <b>qui</b> et <b>quand</b>. Un livre peut être lu plusieurs fois et par plusieurs personnes : chaque lecture s’ajoute à la rubrique « Lectures » de la fiche et compte dans les statistiques.</li>
   <li><b>Résumé, notes, citations :</b> dans la fiche, touche la rubrique et écris ; c’est enregistré au fil de la frappe. Chaque citation se modifie ou se supprime.</li>
   <li><b>Journal culturel :</b> onglet du même nom. Le + ajoute une sortie (théâtre, cinéma, musée, concert…), vue ou « à voir » avec sa date limite. « Mes répliques » sert à apprendre un rôle : ajoute les répliques une à une ou colle une scène entière, puis « S’entraîner ».</li>
   <li><b>Inventaire :</b> onglet « À compléter », « Lancer l’inventaire » : scanne tes livres un par un, l’appli associe chaque code-barres à la bonne fiche (un toucher pour confirmer). Ensuite, ces livres sont reconnus instantanément au scan en librairie.</li>
   <li><b>Réminiscences :</b> chaque lecteur choisit ses thèmes (genres de livres, types de sorties, types de questions) et fait chaque jour une petite séance. Les questions sur les auteurs, les époques, les citations, les mises en scène et les lieux se fabriquent toutes seules à partir des fiches ; on peut aussi écrire ses propres cartes ou les faire préparer par Claude, dans la fiche d’un livre ou d’une sortie (« Cartes de mémoire »). Une carte sue revient de plus en plus tard, une carte ratée revient le lendemain.</li><li><b>Citations :</b> l’onglet les classe par genre. Sur la fiche du livre, « ★ Dans l’onglet Citations » permet de choisir celles qui y figurent.</li><li><b>Plusieurs livres en un (coffret, recueil, intégrale) :</b> dans le formulaire du livre, cadre « Plusieurs livres en un » : tape le titre de chaque œuvre puis « ＋ Ajouter ». Une œuvre que tu n’as pas encore en fiche est créée automatiquement.</li><li><b>Deux exemplaires, deux ISBN :</b> une fiche peut avoir plusieurs ISBN (séparés par une virgule). À l’inventaire, scanner le second exemplaire ajoute son ISBN sans remplacer le premier.</li><li><b>Titre presque identique :</b> quand tu crées un livre et que l’appli reconnaît un titre que tu as déjà, le bouton « C’est ce livre : l’associer » complète la fiche existante au lieu de créer un doublon.</li>
   <li><b>Fiches incomplètes :</b> onglet « À compléter » (bouton d’enrichissement automatique). Le même onglet liste aussi les livres sans genre, sans année, lus sans lecteur, et les doublons probables.</li></ul>
  <h4>Partager la bibliothèque entre appareils (Supabase)</h4>
  <p class="note">Sans cette étape, tes livres restent dans le navigateur de chaque appareil (bouton « Non synchronisé »). Avec Supabase, gratuit, Mélanie et Cédric voient la même bibliothèque, protégée par un code d’accès. À faire une seule fois, environ 15 minutes, de préférence depuis un ordinateur. Les intitulés de Supabase peuvent légèrement changer.</p>
  <ol>
   <li><b>Créer le projet.</b> Sur <code>supabase.com</code> : « Start your project », crée un compte gratuit, puis « New project ». Nom : <code>ma-bibliotheque</code> ; région : Europe (Paris ou Frankfurt) ; invente un mot de passe de base de données (note-le, il ne sert plus ensuite) ; offre « Free ». Attends environ 2 minutes.</li>
   <li><b>Créer les tables.</b> (Si tu as déjà fait cette étape avant le journal culturel, relance simplement le fichier <code>supabase.sql</code> : il ajoute la table « journal » sans toucher à tes livres.)  Menu de gauche « SQL Editor », « New query ». Ouvre le fichier <code>supabase.sql</code> (dans ton dépôt GitHub), copie tout son contenu, colle-le et clique « Run ». Le message « Success » doit apparaître.</li>
   <li><b>Interdire les inscriptions (essentiel).</b> « Authentication », puis « Sign In / Providers » (ou « Providers »), « Email » : désactive <b>« Allow new users to sign up »</b> et enregistre. Ainsi personne ne peut se créer un compte.</li>
   <li><b>Créer le compte commun.</b> « Authentication », « Users », « Add user », « Create new user » : e-mail exactement <code>lecteurs@ma-bibliotheque.app</code> ; mot de passe = <b>ton code d’accès</b> (au moins 10 caractères, à partager à deux) ; coche « Auto Confirm User » ; « Create user ».</li>
   <li><b>Copier les deux clés.</b> Roue crantée « Project Settings », « API » (ou « API Keys ») : copie l’<b>URL du projet</b> et la clé <b>publique</b> (« anon » ou « publishable »). Ne copie jamais la clé « service_role ».</li>
   <li><b>Les coller dans l’appli.</b> Sur GitHub, ouvre le fichier <code>config.js</code> de ton dépôt, clique sur le crayon, remplis <code>url:'…'</code> et <code>key:'…'</code> entre les guillemets, puis « Commit changes ». Tu peux aussi m’envoyer l’URL et la clé dans le chat : je prépare le fichier.</li>
   <li><b>Premier appareil.</b> Recharge l’appli deux fois : elle demande le code d’accès, saisis-le. Le bouton en haut passe à « Synchronisé ». Puis, dans Accueil tout en bas, « Importer » ton fichier <code>mes-livres.json</code> (une seule fois) : les livres partent dans la base.</li>
   <li><b>Autres appareils.</b> Ouvre le site, saisis le code : la bibliothèque arrive toute seule. Dans Accueil tout en bas, « Je suis » : choisis ton prénom.</li></ol>
  <p class="note"><b>À savoir :</b> un projet gratuit se met en pause après environ 7 jours sans activité (il suffit de cliquer « Restore project » sur supabase.com, rien n’est perdu). Supabase ne propose pas de sauvegarde téléchargeable en gratuit : garde l’habitude de « Sauvegarder (fichier) ». Ne dépose jamais <code>mes-livres.json</code> sur GitHub : le dépôt est public.</p>
  </details>
  <div id="outils">${sauvTxt}
   <div class="boutons"><button data-a="sauvegarder">Sauvegarder (fichier)</button><button data-a="importer">Importer</button><button data-a="csv">Export Excel (CSV)</button><button data-a="modele">Modèle CSV</button></div>
   <div class="boutons"><span style="font-size:14px">Je suis :</span><select id="moi" style="width:auto">${[...new Set([...lec,meta.lecteur].filter(Boolean))].map(n=>`<option ${n===meta.lecteur?'selected':''}>${esc(n)}</option>`).join('')||'<option value="">—</option>'}</select><button data-a="nouveaulecteur">Ajouter un lecteur</button></div>
   <div class="boutons"><button data-a="photobandeau">Photo d’en-tête</button><button data-a="photoreset">Photo d’origine</button></div>
   <div class="boutons"><button data-a="remplacer" class="danger">Remplacer toute la bibliothèque par un fichier</button></div></div>`;
}
/* ---- Bilan de l'année (suit l'année choisie avec ◀ ▶) ---- */
/* liste repliable : les n premiers visibles, le reste dans un menu déroulant */
const deroul=(arr,n,nom,sep)=>arr.length<=n?arr.join(sep):arr.slice(0,n).join(sep)+`<details class="deroule"><summary>et ${arr.length-n} autres ${nom}</summary>${arr.slice(n).join(sep)}</details>`;
function bilan(R){
  const A=anneeGraph,nav=`<div class="nav"><button data-a="annee" data-d="-1" aria-label="Année précédente">◀</button><b>${anneeGraph}</b><button data-a="annee" data-d="1" aria-label="Année suivante">▶</button></div>`;
  const ici=R.filter(r=>anneeL(r)===A);
  /* sorties vues dans l'année (journal culturel) : théâtre et cinéma toujours affichés, les autres s'il y en a */
  const vues=journal.filter(o=>o.kind==='sortie'&&o.statut==='Vu'&&String(o.date).slice(0,4)===String(A));
  const nS=t=>vues.filter(o=>o.type===t).length;
  const tuilesS=tuilesSorties(vues,'bilansortie','');
  const groupe=(titre,html)=>`<div class="bgroupe"><h4>${titre}</h4>${html}</div>`;
  const sortiesG=groupe(`Sorties culturelles <em>${vues.length}</em>`,tuilesS);
  if(!ici.length)return `<div class="carton bilan"><h3>Bilan de l’année</h3>${nav}${groupe('Lectures',`<p class="note" style="text-align:center">Aucune lecture datée en ${A}.</p>`)}${sortiesG}</div>`;
  const livresAn=[...new Map(ici.map(r=>[r.l.id,r.l])).values()];
  const pages=ici.reduce((a,r)=>a+(+r.l.pages||0),0),sansPages=ici.filter(r=>!(+r.l.pages)).length;
  const top=livresAn.filter(l=>l.note!=='').sort((a,b)=>b.note-a.note)[0];
  const coeurs=livresAn.filter(l=>l.coeur);
  const avant=new Set(R.filter(r=>anneeL(r)!==null&&anneeL(r)<A).map(r=>norm(r.l.auteur)).filter(Boolean));
  const decouverts=[...new Set(livresAn.map(l=>l.auteur).filter(a=>a&&!avant.has(norm(a))))].sort(fr);
  const cg={};livresAn.forEach(l=>genresDe(l).forEach(g=>cg[g]=(cg[g]||0)+1));const gTop=Object.entries(cg).sort((a,b)=>b[1]-a[1])[0];
  const parP={};ici.forEach(r=>{const n=r.qui||'Sans lecteur';parP[n]=(parP[n]||0)+1});
  const relus=livresAn.filter(l=>l.lectures.filter(r=>anneeL(r)===A).length>1||l.lectures.some(r=>anneeL(r)!==null&&anneeL(r)<A)).length;
  const t=(n,lib)=>`<div class="chiffre"><b>${n}</b><span>${lib}</span></div>`;
  const lien=l=>`<a data-id="${esc(l.id)}">${esc(l.titre)}</a>`;
  const sj=vues.filter(o=>o.coeur),topS=vues.filter(o=>o.note!=='').sort((a,b)=>b.note-a.note)[0];
  return `<div class="carton bilan"><h3>Bilan de l’année</h3>${nav}
   ${groupe(`Lectures <em>${ici.length}</em>`,`<div class="chiffres">${t(ici.length,'lecture'+(ici.length>1?'s':''))}${t(pages.toLocaleString('fr-FR'),'pages lues')}${t(decouverts.length,'auteur'+(decouverts.length>1?'s':'')+' découvert'+(decouverts.length>1?'s':''))}${t(coeurs.length,'coup'+(coeurs.length>1?'s':'')+' de cœur')}</div>`)}
   ${sortiesG}
   <div class="bfaits">
    ${top?`<div><span>Livre le mieux noté</span>${lien(top)} <em class="pill">${esc(top.note)}/10</em></div>`:''}
    ${topS?`<div><span>Sortie la mieux notée</span><a data-sortie="${esc(topS.id)}">${esc(topS.titre)}</a> <em class="pill">${esc(topS.note)}/10</em></div>`:''}
    ${gTop?`<div><span>Genre dominant</span>${esc(gTop[0])} (${gTop[1]})</div>`:''}
    <div><span>Par lecteur</span>${Object.entries(parP).map(([n,k])=>esc(n)+' : '+k).join(' · ')}${relus?` · ${relus} relu${relus>1?'s':''}`:''}</div>
   </div>
   ${coeurs.length||sj.length||decouverts.length?`<details class="deroule bdetail"><summary>Coups de cœur et auteurs découverts</summary><dl>
    ${coeurs.length?`<dt>Livres coups de cœur</dt><dd>${coeurs.map(lien).join('')}</dd>`:''}
    ${sj.length?`<dt>Sorties coups de cœur</dt><dd>${sj.map(o=>`<a data-sortie="${esc(o.id)}">${esc(o.titre)}</a>`).join('')}</dd>`:''}
    ${decouverts.length?`<dt>Auteurs découverts</dt><dd>${decouverts.map(esc).join(', ')}</dd>`:''}
   </dl></details>`:''}
   ${sansPages?`<p class="note">${sansPages} lecture(s) de livres sans nombre de pages ne comptent pas dans le total.</p>`:''}</div>`;
}
/* ---- Statistiques par auteur ---- */
let tousAuteurs=false;
function statAuteurs(){
  const m=new Map();
  for(const l of livres){if(!l.auteur)continue;const k=norm(l.auteur);if(!m.has(k))m.set(k,{nom:l.auteur,poss:0,veux:0,lus:0});const a=m.get(k);
    if(l.possession===P_AI&&!l.dans.length)a.poss++;if(l.possession===P_VEUX)a.veux++;if(l.lectures.length)a.lus++}
  const liste=[...m.values()].filter(a=>a.poss||a.lus||a.veux).sort((a,b)=>b.poss-a.poss||b.lus-a.lus||fr(a.nom,b.nom));
  if(!liste.length)return '';
  const n=tousAuteurs?liste.length:10,max=Math.max(1,...liste.map(a=>a.poss));
  return `<div class="carton auteurs"><h3>Auteurs les plus présents</h3><p class="note">${liste.length} auteurs. Touche un nom pour voir ses livres.</p>
  <table class="tauteurs"><thead><tr><th>Auteur</th><th>Possédés</th><th>Lus</th></tr></thead><tbody>${liste.slice(0,n).map(a=>`<tr><td><button class="nomaut" data-a="auteur" data-v="${esc(a.nom)}">${esc(a.nom)}</button></td><td><span class="jauge"><i style="width:${a.poss/max*100}%"></i></span>${a.poss}</td><td>${a.lus||''}</td></tr>`).join('')}</tbody></table>
  ${liste.length>10?`<button class="plus" data-a="tousauteurs">${tousAuteurs?'Ne garder que les 10 premiers':'Voir les '+liste.length+' auteurs'}</button>`:''}</div>`;
}
function banniere(){
  if(enLigne()||!livres.length||plusTard)return '';
  const j=meta.sauvDate?Math.floor((Date.now()-meta.sauvDate)/864e5):null;
  if(!(meta.sauvDate?(j>=30||meta.modifs>=20):meta.modifs>=5))return '';
  return `<div class="banniere">${meta.sauvDate?`Dernière sauvegarde il y a ${j} jour(s).`:'Tu n’as encore jamais sauvegardé ta bibliothèque.'} Si ton téléphone est perdu, tes livres le sont aussi.<div class="actions"><button class="plein" data-a="sauvegarder">Sauvegarder maintenant</button><button data-a="plustard">Plus tard</button></div></div>`;
}

/* ============ Fiche ============ */
const F_=$('#fiche');
function ouvrir(html){F_.classList.remove('sombre','memoire');F_.innerHTML=`<div class="page">${html}</div>`;if(!F_.open)F_.showModal();F_.scrollTop=0}
const champ=(l,f,html,vide='à renseigner',bloc=false)=>`<button class="champ${html?'':' vide'}${bloc?' bloc':''}" data-a="champ" data-id="${esc(l.id)}" data-f="${f}">${html||('+ '+vide)}${html?'<b>✎</b>':''}</button>`;
const rangee=(t,l,f,html,vide)=>`<dt>${t}</dt><dd>${champ(l,f,html,vide)}</dd>`;
/* ---- édition en place (résumé, notes, citations, lectures) : tout est enregistré au fil de la frappe ---- */
let edition=null,tSauve=null;
const editeurTexte=v=>`<div class="ed"><textarea class="edtexte" rows="5">${esc(v)}</textarea><div class="actions" style="margin-top:8px"><button class="plein" data-a="okTexte">Terminé</button><button data-a="annulerTexte">Annuler</button></div><p class="note">Enregistré automatiquement pendant que tu écris.</p></div>`;
function blocTexte(l,k,titre,vide){
  const ouvert=edition&&edition.id===l.id&&edition.k===k;
  return `<h3>${titre}</h3>`+(ouvert?editeurTexte(l[k]):`<button class="champ bloc${l[k]?'':' vide'}" data-a="edtexte" data-k="${k}" data-id="${esc(l.id)}">${l[k]?esc(l[k])+'<b>✎</b>':'+ '+vide}</button>`);
}
function choixLecteur(defaut){
  const lec=lecteurs();
  return `<select id="edQui">${lec.map(n=>`<option ${n===defaut?'selected':''}>${esc(n)}</option>`).join('')}<option value="__autre"${lec.length?'':' selected'}>Autre personne…</option></select><input id="edAutre" placeholder="Prénom" style="margin-top:6px;${lec.length?'display:none':''}">`;
}
function blocLectures(l){
  const k=edition&&edition.id===l.id?edition.k:'';
  const ligne=(r,i)=>`<li>${r.qui?esc(r.qui):'<i>lecteur non renseigné</i>'}${r.date?' · '+dateFr(r.date):' · <i>date inconnue</i>'} <button class="mini" data-a="suplecture" data-i="${i}" data-id="${esc(l.id)}" aria-label="Supprimer cette lecture">✕</button></li>`;
  const ed=k==='lecture'||k==='encours'?`<div class="ed edlec"><label>${k==='lecture'?'Qui l’a lu ?':'Qui le lit en ce moment ?'}</label>${choixLecteur(edition.qui||meta.lecteur)}${k==='lecture'?`<label>Terminé le</label><input id="edDate" type="date" value="${aujourdhui()}">`:''}<div class="actions"><button class="plein" data-a="oklecture">${k==='lecture'?'Ajouter cette lecture':'Valider'}</button><button data-a="annulerTexte">Annuler</button></div></div>`:'';
  return `<h3 id="hLectures">Lectures</h3>
  ${l.lectures.length?`<ul class="lectures">${l.lectures.map(ligne).join('')}</ul>`:'<p class="note">Pas encore lu.</p>'}
  ${l.encours.length?`<p class="encours">En cours : ${l.encours.map(n=>`<span>${esc(n)} <button class="mini" data-a="finlecture" data-v="${esc(n)}" data-id="${esc(l.id)}">Terminé</button> <button class="mini" data-a="supencours" data-v="${esc(n)}" data-id="${esc(l.id)}" aria-label="Retirer">✕</button></span>`).join(' ')}</p>`:''}
  ${ed||`<div class="actions" style="margin-top:6px"><button data-a="edlecture" data-k="lecture" data-id="${esc(l.id)}">+ Ajouter une lecture</button></div>`}`;
}
function sauverTexte(){
  if(!edition||!edition.k||!['resume','notes','cit'].includes(edition.k))return;
  const ta=$('.edtexte');if(!ta)return;const l=livres.find(x=>x.id===edition.id);if(!l)return;const v=ta.value;
  if(edition.k==='cit'){if(edition.i===-1){if(!v.trim())return;l.citations.push({texte:v,page:''});edition.i=l.citations.length-1}else if(l.citations[edition.i])l.citations[edition.i].texte=v}
  else l[edition.k]=v;
  touch(l);clearTimeout(tSauve);tSauve=setTimeout(()=>sauver(),700);
}
function fermerEdition(garder=true){
  const l=edition&&livres.find(x=>x.id===edition.id);
  if(l&&['resume','notes','cit'].includes(edition.k)){
    if(!garder){if(edition.k==='cit'){if(edition.i>=0&&edition.orig===undefined)l.citations.splice(edition.i,1);else if(edition.i>=0)l.citations[edition.i].texte=edition.orig}else l[edition.k]=edition.orig}
    if(edition.k==='cit'){l.citations=l.citations.filter(c=>c.texte.trim());}else l[edition.k]=l[edition.k].trim();
    touch(l);clearTimeout(tSauve);sauver();
  }
  edition=null;
}
function voir(id){
  const l=livres.find(x=>x.id===id);if(!l)return;
  const c=couvs[id],ct=contient(l),dd=contenuDans(l);
  const lien=x=>`<a data-id="${esc(x.id)}">${esc(x.titre)}</a>`;
  const liens=(arr,f,vide)=>arr.map(lien).join('')+champ(l,f,arr.length?'':'',vide).replace('class="champ','class="champ'+(arr.length?' vide':''));
  ouvrir(`<button data-a="fermer">← Retour</button>
  <div class="tete">${c?`<img class="grande" src="${esc(c)}" alt="">`:''}<div><h2>${esc(l.titre)}${l.coeur?' ♥':''}</h2><div class="auteur">${champ(l,'auteur',esc(l.auteur),'ajouter l’auteur')}</div><div>${badge(l)}</div></div></div>
  <div class="actions"><button class="plein" data-a="modifier" data-id="${esc(l.id)}">Modifier la fiche</button><button data-a="edlecture" data-k="encours" data-id="${esc(l.id)}">En cours de lecture</button><button data-a="edlecture" data-k="lecture" data-id="${esc(l.id)}">✔ ${l.lectures.length?'Je l’ai relu':'Marquer comme lu'}</button><button data-a="coeur" data-id="${esc(l.id)}">${l.coeur?'♡ Retirer le cœur':'♥ Coup de cœur'}</button></div>
  ${blocLectures(l)}
  ${(()=>{const so=sorties().filter(o=>o.livreId===l.id);return so.length?`<h3>Au journal culturel</h3>${so.map(o=>`<button class="lib" data-sortie="${esc(o.id)}"><b>${esc(libSortie(o))} · ${esc(o.titre)}</b><small>${o.statut==='À voir'?'à voir':dateFr(o.date)}${o.lieu?' · '+esc(o.lieu):''}</small></button>`).join('')}`:''})()}
  ${blocTexte(l,'resume','Résumé','ajouter un résumé')}
  ${blocTexte(l,'notes','Mes notes','ajouter mes notes')}
  <h3>Citations favorites</h3>${l.citations.map((q,i)=>edition&&edition.id===l.id&&edition.k==='cit'&&edition.i===i?editeurTexte(q.texte):`<blockquote>${esc(q.texte)}<small><button data-a="edtexte" data-k="cit" data-i="${i}" data-id="${esc(l.id)}">Modifier</button> <button data-a="suppcit" data-id="${esc(l.id)}" data-i="${i}">Supprimer</button> <button class="carnetcit${q.carnet===false?'':' on'}" data-a="memcarnet" data-id="${esc(l.id)}" data-i="${i}" title="Afficher ou non dans l’onglet Citations">${q.carnet===false?'☆ Pas dans l’onglet Citations':'★ Dans l’onglet Citations'}</button></small></blockquote>`).join('')}
  ${edition&&edition.id===l.id&&edition.k==='cit'&&edition.i===-1?editeurTexte(''):`<button class="champ bloc vide" data-a="edtexte" data-k="cit" data-i="-1" data-id="${esc(l.id)}">+ ajouter une citation</button>`}
  ${blocCartes(l)}
  <p class="note">Touche n’importe quelle ligne ci-dessous pour la renseigner ou la corriger.</p>
  <h3>Fiche du livre</h3><dl>
  ${rangee('Genre',l,'genre',genresDe(l).map(esc).join(' · '),'choisir un genre')}
  ${rangee('Note',l,'note',l.note!==''?esc(l.note)+' / 10':'','noter sur 10')}
  ${rangee('Première parution',l,'parution',esc(l.parution),'année de l’œuvre')}
  ${rangee('Possession',l,'possession',esc(l.possession))}
  ${l.possession===P_VEUX||l.souhaitePar?rangee('Souhaité par',l,'souhaitePar',esc(l.souhaitePar),'qui le souhaite ?'):''}
  ${rangee('Statut',l,'statut',esc(l.statut),'à lire, abandonné…')}
  ${rangee('Série',l,'serie',esc(l.serie),'série')}
  ${rangee('Tome',l,'tome',esc(l.tome),'n° de tome')}
  ${rangee('Éditeur',l,'editeur',esc(l.editeur),'éditeur')}
  ${rangee('Langue',l,'langue',esc(l.langue),'langue')}
  ${rangee('Format',l,'format',esc(l.format),'format')}
  ${rangee('Étagère',l,'etagere',esc(l.etagere),'où est-il rangé ?')}
  ${rangee('Prêté à',l,'pretea',esc(l.pretea),'prêté à')}
  ${rangee('Pages',l,'pages',esc(l.pages),'nombre de pages')}
  ${rangee('Exemplaires',l,'exemplaires',String(l.exemplaires))}
  <dt>Contenu dans</dt><dd>${dd.map(lien).join('')}${champ(l,'dans',dd.length?'':'','relier à un coffret')}</dd>
  ${ct.length||true?`<dt>Contient</dt><dd>${ct.map(lien).join('')}${champ(l,'contient','','ajouter des œuvres')}</dd>`:''}
  ${rangee('ISBN',l,'isbn',esc(l.isbn),'code-barres')}
  <dt>Ajouté</dt><dd>${esc(l.via)}${l.ajouteLe?' · '+new Date(l.ajouteLe).toLocaleDateString('fr-FR'):''}${l.aCompleter?' · à compléter':''}</dd></dl>
`);
}
async function versBandeau(f){try{const bmp=await createImageBitmap(f),sc=Math.min(1,1200/bmp.width),c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}catch(e){alert('Cette image est illisible.')}}
async function lecteurActif(){
  if(meta.lecteur)return meta.lecteur;
  const n=(prompt('Qui lit ce livre ? Indique un prénom (il servira aussi aux statistiques de lecture).')||'').trim();
  if(n){meta.lecteur=n;sauver()}return n;
}

/* ============ Formulaire ============ */
let couvForm,fGenres,fLuPar,fDans,fContient,fNouv=[],fId,fVia,fResume='',fLectures=0,fEncours=0,fStatutInit='';
function majApercu(){const el=$('#apercu');if(!el)return;const c=couvForm===null?null:(couvForm??couvs[fId]);el.innerHTML=c?`<img class="mini" src="${esc(c)}" alt="">`:''}
function chipsLiens(){
  const p=index().parId,h=(arr,w)=>arr.map(i=>p.get(i)).filter(Boolean).map(x=>`<button type="button" data-a="retirerlien" data-w="${w}" data-id="${esc(x.id)}">${esc(x.titre)} ✕</button>`).join('');
  $('#lDans').innerHTML=h(fDans,'dans');$('#lCont').innerHTML=h(fContient,'cont')+fNouv.map((t,i)=>`<button type="button" data-a="retirernouv" data-v="${i}">${esc(t)} <small>(nouveau)</small> ✕</button>`).join('');
}
function optionsLivres(){const s=new Map();livres.filter(x=>x.id!==fId).forEach(x=>{let k=x.titre+(x.auteur?' — '+x.auteur:'');while(s.has(k))k+=' ';s.set(k,x.id)});return s}
let optLivres=new Map();
function editer(id,pre={},focus=''){
  formModifie=false;
  const ex=livres.find(x=>x.id===id);
  const l=ex||{...modele(),titre:pre.titre??$('#q').value,auteur:pre.auteur||'',editeur:pre.editeur||'',pages:pre.pages||'',langue:pre.langue||'',resume:pre.resume||'',isbn:pre.isbn||'',possession:pre.possession||P_AI,via:pre.via||'Manuel',aCompleter:!!pre.aCompleter};
  fId=id||uid();fVia=l.via;couvForm=pre.couverture;
  fGenres=new Set(genresDe(l));fLuPar=new Set();fResume=l.resume||'';fLectures=l.lectures.length;fStatutInit=l.statut;fEncours=l.encours.length;
  fDans=[...l.dans];fContient=ex?contient(ex).map(x=>x.id):[];fNouv=[];
  optLivres=optionsLivres();
  const lec=lecteurs();
  ouvrir(`<button data-a="fermer">← Annuler</button><h2>${id?'Modifier':'Nouveau livre'}</h2>
  <form id="form" data-fid="${esc(id||'')}">
  <div class="actions" style="margin-top:14px"><button type="button" data-a="scanform">Scanner le code-barres</button><button type="button" data-a="photo">Photo du livre</button></div>
  <input type="file" id="photolivre" accept="image/*" capture="environment" hidden>
  <label>ISBN (code-barres ; plusieurs possibles, séparés par une virgule)</label><div class="rangee"><input name="isbn" inputmode="numeric" value="${esc(l.isbn)}"><button type="button" data-a="chercher">Chercher</button></div><div id="msgisbn"></div>
  <label>Titre *</label><input name="titre" required value="${esc(l.titre)}"><div id="doublon"></div>${livres.some(x=>x.id===fId)?`<p class="note">Le résumé, tes notes et les citations se remplissent directement sur la fiche du livre (en haut, sous « Lectures »).</p>`:''}
  <label>Auteur</label><input name="auteur" value="${esc(l.auteur)}">
  <label>Genre (plusieurs choix)</label><div class="puces" id="pGenre">${genresUtilises().map(g=>`<button type="button" data-a="puce" data-w="genre" data-v="${esc(g)}" class="${fGenres.has(g)?'on':''}">${esc(g)}</button>`).join('')}</div>
  <label class="ck"><input type="checkbox" name="coeur" ${l.coeur?'checked':''}> ♥ Coup de cœur</label>
  <div class="deux"><div><label>Note (1 à 10)</label><input name="note" type="number" min="1" max="10" step="0.1" inputmode="decimal" value="${esc(l.note)}"></div>
  <div><label>Première parution</label><input name="parution" type="number" inputmode="numeric" placeholder="année de l’œuvre" value="${esc(l.parution)}"></div></div>
  <div class="deux"><div><label>Possession</label><select name="possession">${POSS.map(p=>`<option ${p===l.possession?'selected':''}>${p}</option>`).join('')}</select></div>
  <div><label>Statut de lecture</label><select name="statut"><option value="">—</option>${STATUTS.map(s=>`<option ${s===l.statut?'selected':''}>${s}</option>`).join('')}</select></div></div>
  <div id="blocLu" class="blocLu" ${l.statut==='Lu'||l.statut==='En cours'?'':'hidden'}>
   <label id="lblLu">${l.statut==='En cours'?'Qui le lit en ce moment ?':'Qui l’a lu ?'}</label>
   <p class="note" id="noteLu">${l.lectures.length?`Déjà lu ${l.lectures.length} fois (voir « Lectures » dans la fiche). Choisis un prénom seulement pour ajouter une nouvelle lecture.`:''}</p>
   <div class="puces" id="pLu">${lec.map(n=>`<button type="button" data-a="puce" data-w="lu" data-v="${esc(n)}">${esc(n)}</button>`).join('')}<button type="button" data-a="nouveaulu">＋ Autre personne</button></div>
   <div id="dateLu" ${l.statut==='En cours'?'hidden':''}><label>Terminé le</label><input name="luDate" type="date" value="${aujourdhui()}"></div>
   <div id="msglecteur"></div></div>
  <label>Souhaité par (si « Je le veux »)</label><input name="souhaitePar" value="${esc(l.souhaitePar)}">
  <div class="deux"><div><label>Série</label><input name="serie" list="listeSeries" value="${esc(l.serie)}"><datalist id="listeSeries">${[...new Set(livres.map(x=>x.serie).filter(Boolean))].map(s=>`<option value="${esc(s)}">`).join('')}</datalist></div>
  <div><label>Tome</label><input name="tome" type="number" inputmode="numeric" value="${esc(l.tome)}"></div></div>
  <label>Éditeur</label><input name="editeur" value="${esc(l.editeur)}">
  <div class="deux"><div><label>Langue</label><select name="langue"><option value="">—</option>${LANGUES.map(s=>`<option ${s===l.langue?'selected':''}>${s}</option>`).join('')}</select></div>
  <div><label>Format</label><select name="format"><option value="">—</option>${FORMATS.map(s=>`<option ${s===l.format?'selected':''}>${s}</option>`).join('')}</select></div></div>
  <div class="deux"><div><label>Étagère</label><select name="etagere"><option value="">—</option>${ETAGERES.map(s=>`<option ${s===l.etagere?'selected':''}>${s}</option>`).join('')}</select></div>
  <div><label>Pages</label><input name="pages" type="number" inputmode="numeric" value="${esc(l.pages)}"></div></div>
  <div class="deux"><div><label>Exemplaires</label><input name="exemplaires" type="number" min="1" inputmode="numeric" value="${esc(l.exemplaires)}"></div>
  <div><label>Prêté à</label><input name="pretea" value="${esc(l.pretea)}"></div></div>
  <fieldset class="coffret"><legend>Plusieurs livres en un (coffret, recueil, intégrale…)</legend>
  <label>Ce volume contient</label><div class="puces" id="lCont"></div><div class="rangee"><input id="ajCont" list="listeLivres" placeholder="Titre d’une œuvre (existante ou nouvelle)…"><button type="button" data-a="ajcont">＋ Ajouter</button></div>
  <p class="note">Tape le titre de chaque œuvre puis « Ajouter » : si tu l’as déjà en fiche, elle est reliée ; sinon une fiche est créée pour elle (même auteur), rangée dans ce volume. Elle comptera dans tes lectures et ressortira à la recherche.</p>
  <label>Ce livre est rangé dans (un coffret, un recueil…)</label><div class="puces" id="lDans"></div><input id="ajDans" list="listeLivres" placeholder="Chercher un titre…"><datalist id="listeLivres">${[...optLivres.keys()].map(k=>`<option value="${esc(k)}">`).join('')}</datalist>
  </fieldset>
  <p class="note">Le résumé, tes notes, tes citations et l’historique des lectures se remplissent directement dans la fiche, après l’enregistrement.</p>
  <label>Couverture</label><div id="apercu"></div><input type="file" id="photocouv" accept="image/*"><div class="actions" style="margin-top:8px"><button type="button" data-a="retirercouv">Retirer la couverture</button></div>
  <label class="ck"><input type="checkbox" name="aCompleter" ${l.aCompleter?'checked':''}> À compléter (fiche à enrichir)</label>
  <p class="note">Ajouté via : ${esc(l.via)}${l.ajouteLe?' le '+new Date(l.ajouteLe).toLocaleDateString('fr-FR'):''}</p>
  <div class="actions"><button class="plein">Enregistrer</button>${id?`<button type="button" class="danger" data-a="supprimer" data-id="${esc(id)}">Retirer ce livre</button>`:''}</div></form>`);
  majApercu();chipsLiens();majDoublon();
  if(focus)setTimeout(()=>focusChamp(focus),60);
}
let formModifie=false;
function focusChamp(f){
  const cible={genre:'#pGenre',luPar:'#pLu',dans:'#ajDans',contient:'#ajCont'}[f]||`[name=${f}]`;
  const el=document.querySelector('#form '+cible);if(!el)return;
  el.scrollIntoView({block:'center'});if(el.focus&&!el.matches('.puces'))el.focus({preventScroll:true});
  const z=el.matches('.puces')?el:(el.closest('div')||el);z.classList.add('flash');setTimeout(()=>z.classList.remove('flash'),1800);
}
async function remplirDepuisISBN(code){
  const m=$('#msgisbn');if(!m)return;
  const isbn=isbnValide(code);
  if(!isbn){m.textContent='ISBN non valide (13 chiffres commençant par 978 ou 979).';return}
  const f=$('#form'),av=String(f.elements.isbn.value).split(/[,;\s/]+/).filter(Boolean);if(!av.includes(isbn))f.elements.isbn.value=[...av.filter(x=>isbnValide(x)),isbn].join(', ');fVia='ISBN';
  const deja=livres.find(l=>aIsbn(l,isbn)&&l.id!==fId),avert=deja?`⚠ Tu as déjà « ${deja.titre} » (même ISBN). `:'';
  m.textContent=avert+'Recherche…';
  let info;try{info=await chercherISBN(isbn)}catch(e){if($('#msgisbn'))$('#msgisbn').textContent=avert+'Pas de réseau : remplis le titre à la main.';return}
  if(!$('#form'))return;
  if(!info){$('#msgisbn').textContent=avert+'Livre introuvable en ligne ('+diagTexte()+') : remplis le titre à la main.';return}
  for(const k of ['titre','auteur','editeur','pages'])if(f.elements[k]&&!String(f.elements[k].value).trim()&&info[k])f.elements[k].value=info[k];
  if(!fResume&&info.resume)fResume=info.resume;
  if(!f.elements.langue.value&&info.langue)f.elements.langue.value=info.langue;
  if(info.couverture&&couvForm===undefined&&!couvs[fId]){couvForm=info.couverture;majApercu()}
  f.elements.titre.dispatchEvent(new Event('input',{bubbles:true}));
  const pr=!deja&&memesTitres(info.titre,info.auteur).filter(x=>x.id!==fId)[0];
  $('#msgisbn').textContent=avert+'✓ Trouvé : '+info.titre+(pr?` — ⚠ tu as déjà ce titre : « ${pr.titre} »${pr.auteur?' de '+pr.auteur:''} (autre édition).`:'');
}
function enregistrer(f){
  const d=Object.fromEntries(new FormData(f));
  const titre=d.titre.trim();if(!titre)return null;
  let l=livres.find(x=>x.id===f.dataset.fid),nouveau=false;
  if(!l){l={...modele(),id:fId,via:fVia,ajouteLe:Date.now()};livres.push(l);nouveau=true}
  const st=d.statut;delete d.luDate;
  Object.assign(l,normaliser({...d,id:l.id,coeur:!!d.coeur,aCompleter:!!d.aCompleter,genre:[...fGenres],luPar:l.luPar,luLe:l.luLe,resume:l.resume||fResume,notes:l.notes,lectures:l.lectures,encours:l.encours,dans:fDans,citations:l.citations,via:l.via,ajouteLe:l.ajouteLe},{garderId:true}));
  /* lecture ajoutée depuis le formulaire */
  const date=f.elements.luDate?f.elements.luDate.value:'';
  if(st==='Lu'){for(const q of fLuPar)if(!l.lectures.some(r=>r.qui===q&&r.date===date))l.lectures.push({qui:q,date});l.encours=l.encours.filter(n=>!fLuPar.has(n))}
  else if(st==='En cours'){for(const q of fLuPar)if(!l.encours.includes(q))l.encours.push(q)}
  else l.encours=[];
  majLecture(l);l.statut=st||l.statut;if(st==='Lu'&&l.encours.length&&!fLuPar.size)l.encours=[];
  /* « Contient » : on met à jour la liste dans chaque autre fiche */
  for(const b of livres){if(b===l)continue;const a=b.dans.includes(l.id),v=fContient.includes(b.id);
    if(v&&!a){b.dans.push(l.id);touch(b)}else if(!v&&a){b.dans=b.dans.filter(x=>x!==l.id);touch(b)}}
  /* œuvres nouvelles tapées dans « Ce volume contient » */
  for(const t of fNouv){const b=normaliser({titre:t,auteur:l.auteur,possession:l.possession,genre:l.genre,dans:[l.id]},{via:'Coffret'});b.ajouteLe=Date.now();touch(b);livres.push(b)}
  fNouv=[];touch(l);return {l,nouveau};
}

/* ============ Vérification en librairie ============ */
/* Retrouver un même titre dans une autre édition (ISBN différent) : on compare les titres sans sous-titre,
   sans articles ni ponctuation, et l'auteur quand on le connaît. Les œuvres rangées dans un coffret comptent. */
const MOTS_VIDES=new Set(['le','la','les','l','un','une','des','de','du','d','et','a','au','aux','en','the','of','an','tome','t','vol','volume','roman','edition','poche']);
const coeurTitre=t=>norm(String(t||'').split(/\s[:–—-]\s|\s?\(|\s?\[|\.\s/)[0]);
const motsTitre=t=>coeurTitre(t).split(' ').filter(m=>m&&!MOTS_VIDES.has(m)&&!/^\d+$/.test(m));
function memesTitres(titre,auteur){
  const c=coeurTitre(titre),m=motsTitre(titre),na=norm(nomAuteur(auteur));
  if(!c)return [];
  const res=[];
  for(const l of livres){
    const lc=coeurTitre(l.titre),lm=motsTitre(l.titre);if(!lc)continue;
    let score=0;
    if(lc===c)score=3;
    else if(Math.min(lc.length,c.length)>=6&&(lc.startsWith(c)||c.startsWith(lc)))score=2;
    else if(m.length&&lm.length&&Math.min(m.length,lm.length)>=2&&(m.every(x=>lm.includes(x))||lm.every(x=>m.includes(x))))score=1;
    if(!score)continue;
    const la=norm(nomAuteur(l.auteur));
    if(na&&la&&na!=='\uffff'&&la!=='\uffff'){if(la===na||norm(l.auteur).includes(na)||norm(auteur).includes(la))score+=2;else score-=2}
    if(score>=2)res.push({l,score});
  }
  return res.sort((a,b)=>b.score-a.score).map(x=>x.l).slice(0,3);
}
const ouSeTrouve=l=>{const d=contenuDans(l);return d.length?` (dans « ${esc(d[0].titre)} »)`:''};
const resultat=(cls,titre,corps,boutons='')=>`<button data-a="fermer">← Fermer</button><div class="resultat ${cls}"><h2>${titre}</h2>${corps}</div><div class="actions">${boutons}</div>`;
async function verifier(){
  const code=await scanner();if(!code)return;
  const isbn=isbnValide(code);
  if(!isbn){ouvrir(resultat('non','Pas un ISBN',`Code lu : ${esc(code)}.<br>Utilise le code-barres au dos du livre (il commence par 978 ou 979).`));return}
  const ici=livres.find(l=>aIsbn(l,isbn));
  if(ici){const btn=`<button class="plein" data-id="${esc(ici.id)}">Voir la fiche</button>`;
    ouvrir(ici.possession===P_VEUX?resultat('maybe','☆ Dans tes envies',`« ${esc(ici.titre)} » est sur ta liste d'envies, pas encore acheté.`,btn)
      :ici.possession===P_EMP?resultat('maybe','↔ Emprunté',`« ${esc(ici.titre)} » est un livre emprunté.`,btn)
      :resultat('ok','✔ Tu l’as déjà',`« ${esc(ici.titre)} »${ici.auteur?' de '+esc(ici.auteur):''}.${ici.exemplaires>1?`<br>Tu as ${ici.exemplaires} exemplaires.`:''}`,btn));return}
  ouvrir(resultat('maybe','Recherche…','Identification du livre en ligne.'));
  let info;
  try{info=await chercherISBN(isbn)}catch(e){ouvrir(resultat('maybe','Pas de réseau','Impossible d’identifier ce livre sans connexion.<br>Cherche-le par son titre dans la barre de recherche.'));return}
  dernier=info?{...info,isbn,via:'ISBN'}:{isbn,via:'ISBN'};
  if(!info){ouvrir(resultat('maybe','Livre introuvable en ligne',`ISBN ${isbn}.<br><small class="diag">${esc(diagTexte())}</small><br>Vérifie dans ta bibliothèque en tapant le titre dans la barre de recherche, ou ajoute-le à la main.`,`<button class="plein" data-a="ajouterinfo" data-p="${P_AI}">Ajouter quand même</button>`));return}
  const proches=memesTitres(info.titre,info.auteur),proche=proches[0];
  const detail=`« ${esc(info.titre)} »${info.auteur?' de '+esc(info.auteur):''}.`;
  if(proche){const veux=proches.every(x=>x.possession===P_VEUX);
    ouvrir(resultat(veux?'maybe':'ok',veux?'☆ Ce titre est dans tes envies':'✔ Tu as déjà ce titre',`${detail}<br>Pas cette édition (ISBN différent), mais tu possèdes :<ul class="proches">${proches.map(x=>`<li>« ${esc(x.titre)} »${x.auteur?' de '+esc(x.auteur):''}${ouSeTrouve(x)}${x.possession!==P_AI?' · '+esc(x.possession):''}</li>`).join('')}</ul>`,`<button class="plein" data-id="${esc(proche.id)}">Voir la fiche</button><button data-a="ajouterinfo" data-p="${P_AI}">C’est un autre livre : l’ajouter</button>`))}
  else ouvrir(resultat('non','✘ Pas dans ta bibliothèque',detail,`<button class="plein" data-a="ajouterinfo" data-p="${P_AI}">Je l’achète : l’ajouter</button><button data-a="ajouterinfo" data-p="${P_VEUX}">☆ Aux envies</button>`));
}

/* ============ Mode inventaire : scanner ses livres pour leur associer leur ISBN ============ */
let invChoix=null,retourInv=null;
const sansIsbn=()=>livres.filter(l=>!l.isbn&&l.possession!==P_VEUX);
function attendreChoix(){return new Promise(r=>{invChoix=r})}
function completerAvec(l,info){
  for(const k of ['auteur','editeur','langue','resume'])if(!l[k]&&info[k])l[k]=k==='langue'?(LANGUES.find(t=>norm(t)===norm(info.langue))||''):info[k];
  if(l.pages===''&&+info.pages)l.pages=+info.pages;
}
/* Titre déjà présent : on le signale et, pour un livre pas encore enregistré, on propose de l’associer à la fiche existante */
function majDoublon(){
  const f=$('#form'),el=$('#doublon');if(!f||!el)return;
  const ds=memesTitres(f.elements.titre.value,f.elements.auteur?f.elements.auteur.value:'').filter(l=>l.id!==fId).slice(0,3);
  const neuf=!livres.some(x=>x.id===fId);
  el.innerHTML=ds.map(d=>`<div class="dbl">Tu as déjà « ${esc(d.titre)} »${d.auteur?' de '+esc(d.auteur):''}${d.isbn?` <small>(ISBN ${esc(d.isbn)})</small>`:''}.${neuf?`<button type="button" class="plein" data-a="assocdoublon" data-id="${esc(d.id)}">C’est ce livre : l’associer</button>`:''}</div>`).join('');
}
/* associe le livre en cours de saisie à une fiche existante : ISBN ajouté (ou posé), champs vides complétés, pas de doublon créé */
async function associerDoublon(id){
  const f=$('#form'),c=livres.find(x=>x.id===id);if(!f||!c)return;
  const nv=String(f.elements.isbn.value).split(/[,;\s/]+/).map(isbnValide).filter(Boolean).filter(i=>!aIsbn(c,i));
  const autre=!!c.isbn&&nv.length>0;
  if(nv.length)c.isbn=isbnsDe(c).concat(nv).join(', ');
  if(autre)c.exemplaires=Math.max(c.exemplaires||1,isbnsDe(c).length);
  const v=k=>f.elements[k]?String(f.elements[k].value).trim():'';
  completerAvec(c,{auteur:v('auteur'),editeur:v('editeur'),langue:v('langue'),pages:v('pages'),resume:fResume});
  if(!c.parution&&v('parution'))c.parution=nombre(v('parution'));
  const cv=couvForm??null;if(cv&&!couvs[c.id])await setCouv(c.id,cv);
  touch(c);sauver();afficher();formModifie=false;
  if(retourInv){const r=retourInv;retourInv=null;F_.close();r({assoc:c,autre});return}
  F_.close();voir(c.id);
}
/* ouvre le formulaire du livre ; à l’enregistrement (ou à l’annulation) on revient à la caméra de l’inventaire */
function ficheInv(l){return new Promise(res=>{retourInv=res;editer(l.id);const t=F_.querySelector('h2');if(t)t.insertAdjacentHTML('afterend','<p class="note">Inventaire : « Enregistrer » te ramène directement à la caméra.</p>')})}
async function inventaire(){
  const inv={assoc:0,deja:0,ajout:0,last:'',msg:'',ok:false};
  for(;;){
    const code=await scanner({titre:`Inventaire · ${inv.assoc} associé${inv.assoc>1?'s':''} · ${sansIsbn().length} livres encore sans ISBN`,ignorer:inv.last,msg:inv.msg,ok:inv.ok,fin:'Terminer l’inventaire'});
    if(!code)break;
    inv.last=code;inv.ok=false;
    const isbn=isbnValide(code);
    if(!isbn){inv.msg='Ce code n’est pas un ISBN (il doit commencer par 978 ou 979).';continue}
    const deja=livres.find(l=>aIsbn(l,isbn));
    if(deja){inv.deja++;inv.ok=true;inv.msg=`✔ Déjà associé : « ${esc(deja.titre)} »`;continue}
    ouvrir(`<div class="resultat maybe"><h2>Recherche…</h2>ISBN ${isbn} : identification du livre en ligne.</div>`);
    let info=null,reseau=true;
    try{info=await chercherISBN(isbn)}catch(e){reseau=false}
    const cands=info?memesTitres(info.titre,info.auteur):[];
    cands.sort((a,b)=>(!!a.isbn)-(!!b.isbn));
    const choixLivre=l=>`<button class="choix" data-a="invassoc" data-id="${esc(l.id)}"><b>« ${esc(l.titre)} »</b>${l.auteur?' de '+esc(l.auteur):''}${ouSeTrouve(l)}${l.isbn?`<small>a déjà un ISBN (${esc(l.isbn)}) : celui-ci sera ajouté (autre exemplaire)</small>`:''}</button>${cands.length>1?`<button class="lienfiche" data-a="invassocfiche" data-id="${esc(l.id)}">✎ Enregistrer et ouvrir sa fiche</button>`:''}`;
    ouvrir(`<p class="invtitre">Inventaire · ISBN ${isbn}</p>
      ${info?`<div class="tete">${info.couverture?`<img class="grande" src="${esc(info.couverture)}" alt="">`:''}<div><h2 style="font-size:26px">${esc(info.titre)}</h2><div class="auteur">${esc(info.auteur||'')}</div><p class="note">${[info.editeur,info.pages?info.pages+' pages':''].filter(Boolean).map(esc).join(' · ')}</p></div></div>`
        :`<h2 style="font-size:26px">${reseau?'Livre introuvable en ligne':'Pas de réseau'}</h2><p class="note">${reseau?esc(diagTexte())+'<br>':''}Choisis la fiche à la main ci-dessous${reseau?'':', ou réessaie plus tard'}.</p>`}
      ${cands.length?`<h3>${cands.length>1?'Lequel est-ce ? Touche la bonne fiche pour enregistrer l’ISBN':'Est-ce bien ce livre ?'}</h3>${cands.map(choixLivre).join('')}`:info?'<p class="note">Aucune fiche de ta bibliothèque ne semble correspondre.</p>':''}
      <h3>${cands.length?'Une autre fiche ?':'Chercher la fiche'}</h3><input id="invq" placeholder="Titre ou auteur…" value=""><div id="invres"></div>
      <div class="actions">${cands.length===1?`<button class="plein" data-a="invassoc" data-id="${esc(cands[0].id)}">✔ Enregistrer et continuer</button><button data-a="invassocfiche" data-id="${esc(cands[0].id)}">✎ Enregistrer et ouvrir la fiche</button><button data-a="invassocfin" data-id="${esc(cands[0].id)}">Enregistrer et terminer</button><button data-a="invpasser">Ce n’est pas ce livre : passer</button>`
        :`${info?`<button data-a="invnouveau">Nouveau livre : l’ajouter</button><button data-a="invnouveaufiche">Ajouter et ouvrir la fiche</button>`:`<button data-a="invcreer">Je ne l’ai pas encore : créer sa fiche</button>`}<button data-a="invpasser">Passer sans enregistrer</button><button data-a="invfin">Terminer</button>`}</div>`);
    const r=await attendreChoix();
    if(r.k==='fin'){F_.close();break}
    if(r.k==='passer'){inv.msg='Livre passé.';continue}
    if(r.k==='assoc'){const l=livres.find(x=>x.id===r.id),autre=!!l.isbn&&!aIsbn(l,isbn);l.isbn=autre?isbnsDe(l).concat(isbn).join(', '):isbn;if(autre)l.exemplaires=Math.max(l.exemplaires||1,isbnsDe(l).length);if(info){completerAvec(l,info);if(info.couverture&&!couvs[l.id])await setCouv(l.id,info.couverture)}touch(l);sauver();inv.assoc++;inv.ok=true;inv.msg=autre?`✔ ISBN ajouté (autre exemplaire) : « ${esc(l.titre)} »`:`✔ Associé : « ${esc(l.titre)} »`;if(r.fin){F_.close();break}if(r.fiche)await ficheInv(l);continue}
    if(r.k==='creer'||(r.k==='nouveau'&&r.fiche)){
      const res=await new Promise(res=>{retourInv=res;editer(null,{...(info||{}),titre:info?info.titre:'',isbn,possession:P_AI,via:'ISBN'});
        if(info&&info.couverture){couvForm=info.couverture;majApercu()}majDoublon();
        const t=F_.querySelector('h2');if(t)t.insertAdjacentHTML('afterend',`<p class="note">${info?'':'Livre introuvable en ligne : remplis au moins le titre. '}« Enregistrer » te ramène directement à la caméra.</p>`)});
      if(res&&res.assoc){inv.assoc++;inv.ok=true;inv.msg=res.autre?`✔ ISBN ajouté (autre exemplaire) : « ${esc(res.assoc.titre)} »`:`✔ Associé : « ${esc(res.assoc.titre)} »`;continue}
      const l=livres.find(x=>aIsbn(x,isbn));if(l){inv.ajout++;inv.ok=true;inv.msg=`✔ Ajouté : « ${esc(l.titre)} »`}else inv.msg='Création annulée.';continue}
    if(r.k==='nouveau'){const l=normaliser({...info,isbn,possession:P_AI,via:'ISBN'});l.ajouteLe=Date.now();livres.push(l);if(info.couverture)await setCouv(l.id,info.couverture);touch(l);sauver();inv.ajout++;inv.ok=true;inv.msg=`✔ Ajouté : « ${esc(l.titre)} »`;if(r.fiche)await ficheInv(l);continue}
  }
  if(F_.open)F_.close();
  afficher();
  if(inv.assoc||inv.deja||inv.ajout)ouvrir(`<button data-a="fermer">← Fermer</button><div class="resultat ok"><h2>Inventaire terminé</h2>${inv.assoc} livre(s) associé(s) à leur ISBN · ${inv.ajout} ajouté(s) · ${inv.deja} déjà fait(s).<br>Il reste ${sansIsbn().length} livres sans ISBN : tu peux reprendre quand tu veux.</div>`);
}

/* ============ Enrichissement automatique ============ */
let stopEnrich=false;
async function enrichirTout(tous){
  const deja=new Set(meta.essais||[]);
  const cible=(tous?livres.filter(l=>!deja.has(l.id)):livres.filter(aComp)),z=$('#progres');let ok=0,essais=0;stopEnrich=false;
  if(!cible.length){z.textContent='Rien à faire : toutes les fiches ont déjà été essayées.';return}
  for(const l of cible){
    if(stopEnrich){break}
    z.innerHTML=`Recherche ${++essais} / ${cible.length}… (${ok} complétée${ok>1?'s':''}) <button data-a="stopenrich">Arrêter</button>`;
    try{if(await enrichir(l))ok++;if(tous)meta.essais.push(l.id)}catch(e){z.textContent='Pas de réseau : arrêt après '+(essais-1)+' fiche(s). Relance plus tard, il reprendra là où il s’est arrêté.';sauver();afficher();return}
    if(essais%20===0)sauver();
    await new Promise(r=>setTimeout(r,250));
  }
  sauver();afficher();$('#progres').textContent=(stopEnrich?'Arrêté : ':'Terminé : ')+`${ok} fiche(s) complétée(s) sur ${essais} essayée(s). Les autres n’ont pas été trouvées en ligne.`;
}

/* ============ Connexion ============ */
function ouvrirConnexion(){
  const d=$('#connexion');if(d.open)return;
  d.innerHTML=`<div class="page"><h2>Code d’accès</h2><p class="note" style="margin-top:12px">Entre le code partagé pour retrouver la bibliothèque sur ce téléphone.</p>
  <input id="code" type="password" autocomplete="current-password" placeholder="Code d’accès"><div id="cmsg" class="note" style="color:#8a2b1d"></div>
  <div class="actions"><button class="plein" data-a="seconnecter">Se connecter</button><button data-a="plustardco">Plus tard</button></div></div>`;
  d.showModal();
}
async function validerConnexion(){
  const c=$('#code').value;if(!c)return;$('#cmsg').textContent='Connexion…';
  try{await connecter(c);$('#connexion').close();etatSync='attente';synchroniser()}
  catch(e){$('#cmsg').textContent=e.message==='code'?'Code incorrect.':'Connexion impossible (pas de réseau ?).'}
}

/* ============ Événements ============ */
const tip=$('#tip');
function montrerTip(e){const t=e.target.closest('[data-tip]');if(!t){tip.style.display='none';return}tip.textContent=t.dataset.tip;tip.style.display='block';const x=Math.min(e.clientX+10,innerWidth-tip.offsetWidth-8);tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,e.clientY-tip.offsetHeight-12)+'px'}
document.addEventListener('pointerover',montrerTip);document.addEventListener('pointermove',e=>{if(tip.style.display==='block')montrerTip(e)});
document.addEventListener('click',async e=>{
  montrerTip(e);
  const b=e.target.closest('button');
  const js=e.target.closest('[data-sortie],[data-role]');if(js&&!(b&&b.dataset.a)){if(js.dataset.sortie)voirSortie(js.dataset.sortie);else voirRole(js.dataset.role);return}
  if(!b){const r=e.target.closest('[data-id]');if(r&&r.tagName!=='BUTTON'){const x=livres.find(l=>l.id===r.dataset.id);if(x){if(!F_.open||true)voir(x.id)}}return}
  const {a,id,vue:vn,poss,dposs,i,p,d,k,w,v}=b.dataset;
  if(vn){allerVue(vn);return}
  if(poss){F.poss=poss;afficher();return}
  if(dposs){dash.poss=dposs;afficher();return}
  if(a&&a.startsWith('mem')){await memAction(a,b.dataset);return}
  switch(a){
    case 'fermer':F_.close();break;
    case 'modifier':if(edition)fermerEdition();editer(id);break;
    case 'supprimer':if(confirm('Retirer ce livre, ses notes et citations ?')){
      livres=livres.filter(l=>l.id!==id);livres.forEach(l=>{if(l.dans.includes(id)){l.dans=l.dans.filter(x=>x!==id);touch(l)}});
      meta.sup[id]=Date.now();sale.delete(id);delCouv(id);sauver();F_.close();afficher()}break;
    case 'edtexte':{if(edition)fermerEdition();const l=livres.find(x=>x.id===id);const ix=i===undefined?undefined:+i;edition={id,k:b.dataset.k,i:ix,orig:b.dataset.k==='cit'?(ix>=0?l.citations[ix].texte:undefined):l[b.dataset.k]};voir(id);const ta=$('.edtexte');if(ta){ta.scrollIntoView({block:'center'});ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}}break;
    case 'okTexte':{const k=edition&&edition.id;fermerEdition(true);if(k){voir(k);afficher()}}break;
    case 'annulerTexte':{const k=edition&&edition.id;fermerEdition(false);if(k)voir(k)}break;
    case 'edlecture':{if(edition)fermerEdition();edition={id,k:b.dataset.k,qui:b.dataset.v};voir(id);const h=$('#hLectures');if(h)h.scrollIntoView({block:'start'})}break;
    case 'finlecture':{if(edition)fermerEdition();edition={id,k:'lecture',qui:v};voir(id);$('#hLectures').scrollIntoView({block:'start'})}break;
    case 'oklecture':{const l=livres.find(x=>x.id===edition.id);let qui=$('#edQui').value;if(qui==='__autre')qui=$('#edAutre').value.trim();
      if(!qui){alert('Indique qui a lu (ou lit) ce livre.');break}
      if(edition.k==='lecture'){const date=$('#edDate').value;if(!l.lectures.some(r=>r.qui===qui&&r.date===date))l.lectures.push({qui,date});l.encours=l.encours.filter(n=>n!==qui);if(l.statut!=='Abandonné')l.statut=l.encours.length?'En cours':'Lu'}
      else{if(!l.encours.includes(qui))l.encours.push(qui);l.statut='En cours'}
      if(!meta.lecteur){meta.lecteur=qui}
      majLecture(l);touch(l);sauver();const k=l.id;edition=null;voir(k);afficher()}break;
    case 'suplecture':if(confirm('Supprimer cette lecture ?')){const l=livres.find(x=>x.id===id);l.lectures.splice(+i,1);majLecture(l);touch(l);sauver();voir(id);afficher()}break;
    case 'supencours':{const l=livres.find(x=>x.id===id);l.encours=l.encours.filter(n=>n!==v);majLecture(l);touch(l);sauver();voir(id);afficher()}break;
    case 'suppcit':if(confirm('Supprimer cette citation ?')){if(edition)fermerEdition();const l=livres.find(x=>x.id===id);l.citations.splice(+i,1);touch(l);sauver();voir(id)}break;
    case 'coeur':{if(edition)fermerEdition();const l=livres.find(x=>x.id===id);l.coeur=!l.coeur;touch(l);sauver();voir(id);afficher()}break;
    case 'jtype':jmode='fil';jFiltreAVoir=false;jtype=jtype===v?'':v;afficher();break;
    case 'jtout':jmode='fil';jtype='';jFiltreAVoir=false;afficher();break;
    case 'javoir':jmode='fil';jtype='';jFiltreAVoir=!jFiltreAVoir;afficher();break;
    case 'jroles':jmode=jmode==='roles'?'fil':'roles';afficher();break;
    case 'stype':{const f=$('#formS');f.elements.type.value=v;$$('#pType button').forEach(x=>x.classList.toggle('on',x.dataset.v===v));majChampsType();formModifie=true}break;
    case 'sstatut':{const f=$('#formS');f.elements.statut.value=v;b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));$('#blocFin').hidden=v!=='À voir';if(v==='À voir'&&f.elements.date.value===aujourdhui())f.elements.date.value='';if(v==='Vu'&&!f.elements.date.value)f.elements.date.value=aujourdhui();$('#lblDate').textContent=v==='À voir'?'Prévu le (si réservé)':'Date';$('#lblAvec').textContent=v==='À voir'?'Avec qui ?':'Vu par';formModifie=true}break;
    case 'savec':fAvec.has(v)?fAvec.delete(v):fAvec.add(v);b.classList.toggle('on',fAvec.has(v));formModifie=true;break;
    case 'savecplus':{const n=(prompt('Prénom de la personne ?')||'').trim();if(n&&!fAvec.has(n)){fAvec.add(n);const nb=document.createElement('button');nb.type='button';nb.dataset.a='savec';nb.dataset.v=n;nb.textContent=n;nb.className='on';b.before(nb)}}break;
    case 'voirsortie':voirSortie(v);break;
    case 'modsortie':editerSortie(v);break;
    case 'jvu':{const o=journal.find(x=>x.id===v);o.statut='Vu';if(!o.date)o.date=aujourdhui();touchJ(o);sauver();afficher();editerSortie(o.id)}break;
    case 'supsortie':if(confirm('Supprimer cette sortie du journal ?')){journal=journal.filter(x=>x.id!==v);journal.forEach(r=>{if(r.sortieId===v){r.sortieId='';touchJ(r)}});meta.supJ[v]=Date.now();saleJ.delete(v);delCouv(v);sauver();F_.close();afficher()}break;
    case 'nvrole':{const s=v&&journal.find(x=>x.id===v);editerRole('',s?{titre:s.titre,auteur:s.auteur,sortieId:s.id,livreId:s.livreId}:{})}break;
    case 'modrole':editerRole(v);break;
    case 'voirrole':edRepl=null;voirRole(v);break;
    case 'suprole':if(confirm('Supprimer ce rôle et toutes ses répliques ?')){journal=journal.filter(x=>x.id!==v);meta.supJ[v]=Date.now();saleJ.delete(v);sauver();F_.close();afficher()}break;
    case 'razrole':if(confirm('Remettre la progression à zéro ?')){const r=journal.find(x=>x.id===v);r.repliques.forEach(x=>{x.su=0;x.rate=0;x.dernier=''});touchJ(r);sauver();voirRole(v);afficher()}break;
    case 'edrepl':edRepl={id:v,i:+i};voirRole(v);{const t=$('#rTxt');if(t){t.scrollIntoView({block:'center'});($('#rSig')&&!$('#rSig').value?$('#rQui'):t).focus()}}break;
    case 'annulrepl':{const id2=edRepl&&edRepl.id;edRepl=null;if(id2)voirRole(id2)}break;
    case 'okrepl':{const r=journal.find(x=>x.id===edRepl.id),t=$('#rTxt').value.trim();if(!t){alert('Écris ta réplique.');break}
      const x={signalQui:$('#rQui').value.trim(),signal:$('#rSig').value.trim(),texte:t};
      if(edRepl.i<0)r.repliques.push({...x,su:0,rate:0,dernier:''});else{const old=r.repliques[edRepl.i];const ch=old.texte!==t;Object.assign(old,x);if(ch){old.dernier='';old.su=0;old.rate=0}}
      touchJ(r);sauver();const id2=r.id;edRepl=null;voirRole(id2);afficher()}break;
    case 'suprepl':if(confirm('Supprimer cette réplique ?')){const r=journal.find(x=>x.id===v);r.repliques.splice(+i,1);touchJ(r);sauver();voirRole(v);afficher()}break;
    case 'collerscene':{const r=journal.find(x=>x.id===v);$('#zoneColler').innerHTML=`<div class="ed"><label style="margin-top:0">Colle le texte de la scène</label><p class="note">Chaque réplique doit commencer par le nom du personnage (« CYRANO. », « CYRANO : » ou « Cyrano : »). Les indications entre parenthèses sont gardées.</p><textarea id="scTexte" rows="8"></textarea><label>Mon personnage</label><input id="scPerso" value="${esc(r.personnage)}"><div class="actions"><button class="plein" data-a="decouper" data-v="${esc(v)}">Découper</button><button data-a="voirrole" data-v="${esc(v)}">Annuler</button></div><div id="scRes"></div></div>`;$('#scTexte').focus()}break;
    case 'decouper':{const res=decouperScene($('#scTexte').value,$('#scPerso').value);window._decoupe=res;
      $('#scRes').innerHTML=!res.blocs.length?'<p class="note">Aucune réplique reconnue : vérifie que chaque réplique commence par le nom du personnage suivi d’un point ou de deux-points.</p>'
        :`<p class="note">${res.blocs.length} répliques reconnues (${[...new Set(res.blocs.map(x=>x.qui))].map(esc).join(', ')}), dont <b>${res.repl.length}</b> pour ${esc($('#scPerso').value||'ton personnage')}.</p>${res.repl.slice(0,3).map(x=>`<div class="repl"><div class="sig"><small>${esc(x.signalQui||'Début')}</small>${esc(x.signal.slice(0,120))}</div><div class="moi">${esc(x.texte.slice(0,160))}</div></div>`).join('')}${res.repl.length?`<div class="actions"><button class="plein" data-a="ajouterscene" data-v="${esc(v)}">Ajouter ces ${res.repl.length} répliques</button></div>`:''}`}break;
    case 'ajouterscene':{const r=journal.find(x=>x.id===v),res=window._decoupe;if(!res)break;if(!r.personnage&&$('#scPerso').value.trim())r.personnage=$('#scPerso').value.trim();
      res.repl.forEach(x=>r.repliques.push({...x,su:0,rate:0,dernier:''}));touchJ(r);sauver();window._decoupe=null;voirRole(v);afficher()}break;
    case 'entrainer':entrainer(v,k==='rate');break;
    case 'entindice':ent.mots++;carteEnt();break;
    case 'entrevele':ent.revele=true;carteEnt();break;
    case 'entres':{const r=journal.find(x=>x.id===ent.id),x=r.repliques[ent.ordre[ent.k]];if(v==='su'){x.su++;ent.su++}else{x.rate++;ent.rate++}x.dernier=v;touchJ(r);sauver();ent.k++;ent.mots=0;ent.revele=false;carteEnt()}break;
    case 'plus':lim[k]=(lim[k]||(b.dataset.pas?30:PAS))+(+p||+b.dataset.pas||PAS);afficher();break;
    case 'sans':F.sans=!F.sans;afficher();break;
    case 'annee':anneeGraph+=+d;afficher();break;
    case 'plustard':plusTard=true;afficher();break;
    case 'sauvegarder':await exporter();meta.sauvDate=Date.now();meta.modifs=0;ecrire(CLE+'.meta',JSON.stringify({...meta,sale:[...sale],saleC:[...saleC]}));afficher();break;
    case 'importer':$('#fichier').click();break;
    case 'remplacer':$('#fichier2').click();break;
    case 'csv':exporterCSV();break;
    case 'modele':modeleCSV();break;
    case 'nouveaulecteur':{const n=(prompt('Prénom du lecteur ?')||'').trim();if(n){meta.lecteur=n;sauver();afficher()}}break;
    case 'enrichir':enrichirTout(false);break;
    case 'enrichirtout':if(confirm('Chercher en ligne les informations manquantes de toute la bibliothèque ? Cela peut prendre plusieurs minutes ; tu peux arrêter à tout moment et reprendre plus tard.'))enrichirTout(true);break;
    case 'auteur':$('#q').value=v;vue='recherche';lim={};afficher();scrollTo(0,0);break;
    case 'genre':$('#q').value='';if(v==='Sans genre'){allerVue('completer');break}allerVue('tous');F.poss=P_AI;F.genre=v;afficher();break;
    case 'tousauteurs':tousAuteurs=!tousAuteurs;afficher();break;
    case 'inventaire':inventaire();break;
    case 'invassoc':case 'invassocfin':case 'invassocfiche':if(invChoix){const f=invChoix;invChoix=null;f({k:'assoc',id,fin:a==='invassocfin',fiche:a==='invassocfiche'})}break;
    case 'invcreer':if(invChoix){const f=invChoix;invChoix=null;f({k:'creer'})}break;
    case 'invnouveaufiche':if(invChoix){const f=invChoix;invChoix=null;f({k:'nouveau',fiche:true})}break;
    case 'invnouveau':case 'invpasser':case 'invfin':if(invChoix){const f=invChoix;invChoix=null;f({k:a.slice(3)})}break;
    case 'stopenrich':stopEnrich=true;break;
    case 'champ':if(edition)fermerEdition();editer(id,{},b.dataset.f);break;
    case 'photobandeau':$('#fichierBandeau').click();break;
    case 'photoreset':await delCouv('__bandeau');sauver();bandeau();break;
    case 'scanform':{const c=await scanner();if(c)remplirDepuisISBN(c)}break;
    case 'photo':$('#photolivre').click();break;
    case 'chercher':remplirDepuisISBN($('[name=isbn]').value.split(/[,;\s/]+/).filter(Boolean).pop()||'');break;
    case 'retirercouv':couvForm=null;majApercu();break;
    case 'ajouterinfo':F_.close();editer(null,{...dernier,possession:p});break;
    case 'puce':{formModifie=true;const s=w==='genre'?fGenres:fLuPar;s.has(v)?s.delete(v):s.add(v);b.classList.toggle('on')}break;
    case 'nouveaulu':{const n=(prompt('Prénom de la personne ?')||'').trim();if(n){fLuPar.add(n);const nb=document.createElement('button');nb.type='button';nb.dataset.a='puce';nb.dataset.w='lu';nb.dataset.v=n;nb.className='on';nb.textContent=n;b.before(nb)}}break;
    case 'livresposs':allerVue('tous');F.poss=v;afficher();break;
    case 'modelivres':modeLivres=v;ecrire(CLE+'.modelivres',v);lim={};afficher();break;
    case 'ancre':{const el=document.getElementById(v);if(el)scrollTo({top:el.getBoundingClientRect().top+scrollY-$('header').offsetHeight-6,behavior:'smooth'})}break;
    case 'sgenre':{const h=$('#formS').elements.genreS;h.value=h.value===v?'':v;$$('#pGenreS button').forEach(x=>x.classList.toggle('on',x.dataset.v===h.value));formModifie=true}break;
    case 'bilansortie':jmode='fil';jtype=v;jFiltreAVoir=false;allerVue('journal');break;
    case 'assocdoublon':associerDoublon(id);break;
    case 'citgenre':citG=v;lim={};afficher();scrollTo(0,0);break;
    case 'ajcont':{const inp=$('#ajCont'),v=inp.value.trim();if(!v)break;formModifie=true;const id=optLivres.get(inp.value)||optLivres.get(v);if(id){if(!fContient.includes(id))fContient.push(id)}else if(!fNouv.some(t=>norm(t)===norm(v)))fNouv.push(v);inp.value='';chipsLiens();inp.focus()}break;
    case 'retirernouv':{formModifie=true;fNouv.splice(+v,1);chipsLiens()}break;
    case 'retirerlien':{formModifie=true;const arr=w==='dans'?fDans:fContient;arr.splice(arr.indexOf(id),1);chipsLiens()}break;
    case 'seconnecter':validerConnexion();break;
    case 'plustardco':$('#connexion').close();break;
    default:if(id){if(b.dataset.edit)editer(id);else voir(id)}
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='invq'){const mots=norm(e.target.value).split(' ').filter(Boolean),t=index().texte;
    const res=mots.length?livres.filter(l=>mots.every(m=>norm(l.titre+' '+l.auteur).includes(m))).sort((a,b)=>(!!a.isbn)-(!!b.isbn)||parTitre(a,b)).slice(0,6):[];
    $('#invres').innerHTML=res.map(l=>`<button class="choix" data-a="invassoc" data-id="${esc(l.id)}"><b>« ${esc(l.titre)} »</b>${l.auteur?' de '+esc(l.auteur):''}${l.isbn?'<small>a déjà un ISBN : celui-ci sera ajouté (autre exemplaire)</small>':''}</button><button class="lienfiche" data-a="invassocfiche" data-id="${esc(l.id)}">✎ Enregistrer et ouvrir sa fiche</button>`).join('')||(mots.length?'<p class="note">Aucune fiche trouvée.</p>':'')}
  if(e.target.classList&&e.target.classList.contains('edtexte'))sauverTexte();
  if(e.target.id==='edQui'||e.target.id==='edAutre'){}
  if(e.target.id==='q'){if(vue==='accueil'&&e.target.value.trim())vue='recherche';else if(vue==='recherche'&&!e.target.value.trim())vue='accueil';lim={};afficher();scrollTo(0,0)}
  if((e.target.name==='titre'||e.target.name==='auteur')&&e.target.form&&e.target.form.id==='form')majDoublon();
  if(e.target.id==='dAuteur'){dash.auteur=e.target.value;clearTimeout(window._ta);window._ta=setTimeout(()=>{const p=e.target.selectionStart;afficher();const n=$('#dAuteur');if(n){n.focus();n.setSelectionRange(p,p)}},350)}
  if(e.target.id==='ajDans'||e.target.id==='ajCont'){const id=optLivres.get(e.target.value);if(id){const arr=e.target.id==='ajDans'?fDans:fContient;if(!arr.includes(id))arr.push(id);e.target.value='';chipsLiens()}}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='code')validerConnexion();if(e.key==='Enter'&&e.target.id==='ajCont'){e.preventDefault();$('[data-a=ajcont]').click()}});
document.addEventListener('change',async e=>{
  if(e.target.dataset&&e.target.dataset.mem){memChange(e.target);return}
  const t=e.target;
  if(t.id==='edQui'){$('#edAutre').style.display=t.value==='__autre'?'':'none';if(t.value==='__autre')$('#edAutre').focus()}
  if(t.id==='selGenre'){F.genre=t.value;afficher()}
  if(t.id==='selStatut'){F.statut=t.value;afficher()}
  if(t.id==='selEtagere'){F.etagere=t.value;afficher()}
  if(t.id==='dGenre'){dash.genre=t.value;afficher()}
  if(t.id==='moi'){meta.lecteur=t.value;sauver()}
  if(t.name==='statut'){
    const lu=t.value==='Lu',ec=t.value==='En cours';$('#blocLu').hidden=!(lu||ec);$('#dateLu').hidden=!lu;
    $('#lblLu').textContent=ec?'Qui le lit en ce moment ?':'Qui l’a lu ?';
    const deja=lu?fLectures>0:ec?fEncours>0:true;
    if((lu||ec)&&!fLuPar.size&&!deja&&meta.lecteur){fLuPar.add(meta.lecteur);if(![...$$('#pLu [data-v]')].some(x=>x.dataset.v===meta.lecteur)){const nb=document.createElement('button');nb.type='button';nb.dataset.a='puce';nb.dataset.w='lu';nb.dataset.v=meta.lecteur;nb.textContent=meta.lecteur;$('#pLu [data-a=nouveaulu]').before(nb)}}
    $$('#pLu [data-v]').forEach(x=>x.classList.toggle('on',fLuPar.has(x.dataset.v)));
  }
  if(t.id==='photoSortie'){const fic=t.files[0];if(fic){const c=await fichierVersImage(fic);if(c){fPhoto=c;formModifie=true}}}
  if(t.id==='photocouv'){const fic=t.files[0];if(fic){const c=await fichierVersImage(fic);if(c){couvForm=c;majApercu()}}}
  if(t.id==='photolivre'){
    const fic=t.files[0];if(!fic)return;$('#msgisbn').textContent='Lecture de la photo…';
    const code=await codeDepuisPhoto(fic);
    if(code&&isbnValide(code)){fVia='Photo';await remplirDepuisISBN(code);fVia='Photo'}
    else{const c=await fichierVersImage(fic);if(c&&couvForm===undefined){couvForm=c;majApercu()}fVia='Photo';const f=$('#form');if(f)f.elements.aCompleter.checked=true;$('#msgisbn').textContent='Pas de code-barres lisible : la photo sert de couverture. Remplis le titre (la fiche sera marquée « À compléter »).'}
  }
  if(t.id==='fichierBandeau'){const f=t.files[0];t.value='';if(f){const c=await versBandeau(f);if(c){await setCouv('__bandeau',c);sauver();bandeau()}}}
  if(t.id==='fichier'||t.id==='fichier2'){const f=t.files[0];t.value='';if(f){const r=await importerFichier(f,t.id==='fichier2');if(r){afficher();if(r.j&&!r.n&&!r.comp){alert(`${r.j} élément(s) ajouté(s) au journal culturel.`)}else alert(`${r.j?r.j+' élément(s) de journal · ':''}${r.n} livre(s) ajouté(s), ${r.comp} fiche(s) existante(s) complétée(s), ${r.ign} inchangé(s) ou ignoré(s).`)}}}
});
/* ============ Journal culturel ============ */
let jmode='fil',jtype='',jFiltreAVoir=false,fAvec=new Set(),fPhoto,fSortieId,fRoleId;
const LIB_TYPE={'Théâtre':{auteur:'Auteur',mise:'Mise en scène',distribution:'Distribution',lieu:'Théâtre'},
  'Cinéma':{auteur:'Réalisateur',mise:'',distribution:'Acteurs',lieu:'Cinéma ou plateforme'},
  'Musée':{auteur:'Artiste(s)',mise:'Commissaire',distribution:'',lieu:'Musée'},
  [T_CONCERT]:{auteur:'Compositeur, chorégraphe ou artiste',mise:'Mise en scène ou direction',distribution:'Interprètes',lieu:'Salle'},
  'Autre':{auteur:'Auteur ou artiste',mise:'',distribution:'Avec',lieu:'Lieu'}};
const COUL_TYPE={'Théâtre':'#7a2433','Cinéma':'#25496e','Musée':'#8a5e12',[T_CONCERT]:'#1e5a3a','Autre':'#5a4a6e'};
const COURT_TYPE={'Théâtre':'Théâtre','Cinéma':'Cinéma','Musée':'Musée',[T_CONCERT]:'Concert','Autre':'Autre'};
const LONG_TYPE={...COURT_TYPE,[T_CONCERT]:'Concert, Opéra, Danse, Comédie musicale'};
const SOUS_TYPE={'Théâtre':['pièce vue','pièces vues'],'Cinéma':['film vu','films vus'],'Musée':['visite','visites'],[T_CONCERT]:['opéra, danse, comédie musicale','opéra, danse, comédie musicale'],'Autre':['autre sortie','autres sorties']};
/* nom affiché d'une sortie : « Opéra », « Comédie musicale »… si c'est précisé, sinon le type */
const libSortie=o=>o.genreS||COURT_TYPE[o.type];
const ICONE_TYPE={'Théâtre':'<path d="M4 5c5 2 11 2 16 0v7c0 5-4 8-8 9-4-1-8-4-8-9z"/><path d="M8 10.5c.8-.8 2-.8 2.800 0M13.200 10.500c.8-.8 2-.8 2.800 0M8.500 14.500c2 2 5 2 7 0"/>',
 'Cinéma':'<rect x="3" y="9" width="18" height="11" rx="1"/><path d="M3 9l1-4 16.500-1 .5 4M8 5l2 4M13 4.600l2 4.400"/>',
 'Musée':'<path d="M3 9l9-5 9 5zM5 9v8M9.700 9v8M14.300 9v8M19 9v8M3 20h18M4 17h16"/>',
 [T_CONCERT]:'<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
 'Autre':'<path d="M3 8h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 8v10"/>'};
/* tuiles par type de sortie : mêmes tuiles dans le bilan et dans le journal culturel */
function tuilesSorties(vues,action,actif){
  return `<div class="tsorties">${TYPES_SORTIE.filter(t=>t!=='Autre'||vues.some(o=>o.type===t)||actif===t).map(t=>{const n=vues.filter(o=>o.type===t).length;
    return `<button class="tsortie${actif===t?' on':''}${n?'':' zero'}" style="--c:${COUL_TYPE[t]}" data-a="${action}" data-v="${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE_TYPE[t]}</svg><b>${n}</b><span>${COURT_TYPE[t]}</span><small>${SOUS_TYPE[t][n>1?1:0]}</small></button>`}).join('')}</div>`;
}
const MOIS_C=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const MOIS_L=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const joursAvant=d=>{if(!d)return null;const a=new Date(d+'T00:00:00'),b=new Date(aujourdhui()+'T00:00:00');return Math.round((a-b)/864e5)};
const textJ=o=>norm([o.titre,o.auteur,o.mise,o.distribution,o.lieu,o.type,o.genreS,o.avis,o.phrases,o.personnage,(o.repliques||[]).map(r=>r.texte).join(' ')].join(' '));
function filtreJ(items){const mots=norm($('#q').value).split(' ').filter(Boolean);return mots.length?items.filter(o=>{const t=textJ(o);return mots.every(m=>t.includes(m))}):items}
const pctRole=r=>r.repliques.length?Math.round(r.repliques.filter(x=>x.dernier==='su').length/r.repliques.length*100):0;

function carteSortie(o){
  const d=o.date?o.date.split('-'):null;
  return `<button class="jcarte${o.statut==='À voir'?' avoir':''}" data-sortie="${esc(o.id)}">
   <span class="jdate">${d?`<b>${+d[2]}</b><small>${MOIS_C[+d[1]-1]}</small>`:'<small>sans date</small>'}</span>
   <span class="jcorps"><span class="jtype" style="color:${COUL_TYPE[o.type]}">${esc(libSortie(o))}${o.statut==='À voir'&&o.dateFin?` · jusqu’au ${dateFr(o.dateFin)}`:''}</span>
   <b>${esc(o.titre)||'<i>sans titre</i>'}</b><span class="jsous">${[o.auteur,o.lieu].filter(Boolean).map(esc).join(' · ')}</span>
   <span class="jmeta">${o.note!==''?`<span class="jnote">${String(o.note).replace('.',',')}/10</span>`:''}${o.coeur?'<span class="jcoeur">♥</span>':''}${o.avec.length?`<span>avec ${esc(o.avec.join(', '))}</span>`:''}${o.statut==='À voir'&&o.dateFin&&joursAvant(o.dateFin)!==null&&joursAvant(o.dateFin)>=0?`<span class="jurgent">plus que ${joursAvant(o.dateFin)} j</span>`:''}</span></span></button>`;
}
function vJournal(){
  const an=new Date().getFullYear(),toutes=sorties();
  const vuesAn=toutes.filter(o=>o.statut==='Vu'&&(o.date||'').startsWith(String(an)));
  const rls=roles(),encours=rls.slice().sort((a,b)=>b.maj-a.maj)[0];
  const onglets=`<div class="chips"><button class="${jmode==='fil'&&!jtype&&!jFiltreAVoir?'on':''}" data-a="jtout">Tout</button><button class="${jFiltreAVoir?'on':''}" data-a="javoir">À voir</button><button class="${jmode==='roles'?'on':''}" data-a="jroles">Mes répliques</button></div>`;
  const alerte=session&&meta.journalAbsent?`<div class="banniere">Le journal reste pour l’instant sur cet appareil : la base en ligne n’a pas encore de table « journal ». Ajoute-la dans Supabase (SQL Editor, voir le mode d’emploi) pour le partager entre vos téléphones.</div>`:'';
  if(jmode==='roles')return alerte+onglets+vRoles();
  const tete=`<div class="bgroupe"><h4>Votre année culturelle ${an} <em>${vuesAn.length}</em></h4>${tuilesSorties(vuesAn,'jtype',jtype)}</div>
   <button class="jrepl" data-a="jroles"><span><small>Mes répliques</small>${encours?esc(encours.titre)+(encours.personnage?' · '+esc(encours.personnage):''):'Apprendre un rôle, une scène, un poème'}</span>${encours?`<b>${pctRole(encours)} %<small>sues</small></b>`:'<b>+</b>'}</button>`;
  let items=filtreJ(toutes);if(jtype)items=items.filter(o=>o.type===jtype);
  const avoir=items.filter(o=>o.statut==='À voir').sort((a,b)=>(a.dateFin||a.date||'9999').localeCompare(b.dateFin||b.date||'9999'));
  const vus=items.filter(o=>o.statut==='Vu').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.ajouteLe-a.ajouteLe);
  if(!toutes.length)return alerte+onglets+tete+vide('Ton journal culturel est vide','Touche le <b style="display:inline">+</b> en bas à droite pour noter une pièce, un film, un musée ou un concert. Tu peux aussi noter ce que tu as envie de voir, avec sa date limite.');
  let html='';
  if(avoir.length)html+=`<div class="titrevue"><span>À voir</span><span>${avoir.length}</span></div><div class="jgrille">${avoir.map(carteSortie).join('')}</div>`;
  if(!jFiltreAVoir){const parMois=new Map();
    for(const o of vus){const m=o.date?MOIS_L[+o.date.slice(5,7)-1]+' '+o.date.slice(0,4):'Sans date';if(!parMois.has(m))parMois.set(m,[]);parMois.get(m).push(o)}
    for(const[m,l]of parMois)html+=`<div class="titrevue"><span>${m}</span><span>${l.length}</span></div><div class="jgrille">${l.map(carteSortie).join('')}</div>`}
  return alerte+onglets+tete+(html||vide('Rien ici','Change de filtre ou de recherche.'));
}
/* ---- fiche d'une sortie ---- */
function voirSortie(id){
  const o=journal.find(x=>x.id===id);if(!o)return;const L=LIB_TYPE[o.type],livre=o.livreId&&livres.find(l=>l.id===o.livreId);
  const lignes=[[L.lieu,o.lieu],[L.auteur,o.auteur],[L.mise,o.mise],[L.distribution,o.distribution],['Vu par',o.statut==='Vu'?o.avec.join(', '):''],['Avec',o.statut==='À voir'?o.avec.join(', '):''],['Jusqu’au',o.statut==='À voir'?dateFr(o.dateFin):'']].filter(([k,v])=>k&&v);
  const rl=roles().filter(r=>r.sortieId===o.id);
  ouvrir(`<button data-a="fermer">← Retour</button>
   <div class="tete">${couvs[o.id]?`<img class="grande" src="${esc(couvs[o.id])}" alt="">`:''}<div>
    <p class="jtype" style="color:${COUL_TYPE[o.type]};margin-top:16px">${esc(libSortie(o))}${o.date?' · '+(o.statut==='À voir'?'prévu le ':'')+dateFr(o.date):''}${o.statut==='À voir'?' · <b>à voir</b>':''}</p>
    <h2 style="margin-top:2px">${esc(o.titre)}</h2>${o.auteur?`<div class="auteur">${esc(o.auteur)}</div>`:''}
    <div class="jmeta">${o.note!==''?`<span class="jnote">${String(o.note).replace('.',',')}/10</span>`:''}${o.coeur?'<span class="jcoeur">♥ coup de cœur</span>':''}</div></div></div>
   ${lignes.length?`<dl style="margin-top:14px">${lignes.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`:''}
   ${livre?`<p style="margin-top:10px"><span class="lbl">Œuvre liée</span> <a class="lien" style="display:inline" data-id="${esc(livre.id)}">${esc(livre.titre)}${livre.auteur?' — '+esc(livre.auteur):''}</a> <small class="note">(dans votre bibliothèque)</small></p>`:''}
   <h3>Ce que j’en ai pensé</h3>${o.avis?`<p class="texte">${esc(o.avis)}</p>`:'<p class="note">Rien encore : « Modifier » pour l’écrire.</p>'}
   ${o.phrases?`<h3>Répliques et phrases marquantes</h3>${o.phrases.split(/\n\s*\n|\n/).filter(Boolean).map(t=>`<blockquote>${esc(t)}</blockquote>`).join('')}`:''}
   ${blocCartes(o,'sortie')}
   ${rl.length?`<h3>Rôles appris</h3>${rl.map(r=>`<button class="lib" data-role="${esc(r.id)}"><b>${esc(r.personnage||r.titre)}</b><small>${pctRole(r)} % sues · ${r.repliques.length} répliques</small></button>`).join('')}`:''}
   <div class="actions"><button class="plein" data-a="modsortie" data-v="${esc(o.id)}">Modifier</button>${o.statut==='À voir'?`<button data-a="jvu" data-v="${esc(o.id)}">✔ Je l’ai vu</button>`:''}<button data-a="nvrole" data-v="${esc(o.id)}">Apprendre des répliques</button><button class="danger" data-a="supsortie" data-v="${esc(o.id)}">Supprimer</button></div>`);
}
/* ---- formulaire d'une sortie ---- */
function editerSortie(id,pre={}){
  const o=id?journal.find(x=>x.id===id):normaliserJ({kind:'sortie',type:jtype||'Théâtre',statut:jFiltreAVoir?'À voir':'Vu',date:jFiltreAVoir?'':aujourdhui(),avec:meta.lecteur?[meta.lecteur]:[],...pre});
  fSortieId=id||'';fAvec=new Set(o.avec);fPhoto=undefined;formModifie=false;
  const lec=[...new Set([...lecteurs(),...o.avec])];
  ouvrir(`<h2 style="font-size:28px">${id?'Modifier la sortie':'Nouvelle sortie'}</h2>
  <form id="formS">
   <label>Quoi ?</label><div class="puces" id="pType">${TYPES_SORTIE.map(t=>`<button type="button" data-a="stype" data-v="${esc(t)}" class="${o.type===t?'on':''}">${esc(LONG_TYPE[t])}</button>`).join('')}</div><input type="hidden" name="type" value="${esc(o.type)}">
   <label>Statut</label><div class="puces"><button type="button" data-a="sstatut" data-v="Vu" class="${o.statut==='Vu'?'on':''}">Vu</button><button type="button" data-a="sstatut" data-v="À voir" class="${o.statut==='À voir'?'on':''}">À voir</button></div><input type="hidden" name="statut" value="${esc(o.statut)}">
   <label>Titre *</label><input name="titre" required value="${esc(o.titre)}" placeholder="Titre de la pièce, du film, de l’exposition…">
   <div id="champsType"></div>
   <div class="deux"><div><label id="lblDate">${o.statut==='À voir'?'Prévu le (si réservé)':'Date'}</label><input type="date" name="date" value="${esc(o.date)}"></div><div id="blocFin" ${o.statut==='À voir'?'':'hidden'}><label>Jusqu’au</label><input type="date" name="dateFin" value="${esc(o.dateFin)}"></div></div>
   <label id="lblAvec">${o.statut==='À voir'?'Avec qui ?':'Vu par'}</label><div class="puces" id="pAvec">${lec.map(n=>`<button type="button" data-a="savec" data-v="${esc(n)}" class="${fAvec.has(n)?'on':''}">${esc(n)}</button>`).join('')}<button type="button" data-a="savecplus">＋ Autre personne</button></div>
   <div class="deux"><div><label>Note /10</label><input name="note" inputmode="decimal" value="${esc(o.note)}"></div><div><label class="ck" style="margin-top:34px"><input type="checkbox" name="coeur" ${o.coeur?'checked':''}> Coup de cœur ♥</label></div></div>
   <label>Œuvre liée (un livre de la bibliothèque)</label><input name="livre" list="dlLivres" value="${esc((livres.find(l=>l.id===o.livreId)||{}).titre||'')}" placeholder="Ex. le texte de la pièce"><datalist id="dlLivres">${livres.map(l=>`<option value="${esc(l.titre)}">${esc(l.auteur)}</option>`).join('')}</datalist>
   <label>Ce que j’en ai pensé</label><textarea name="avis" rows="4">${esc(o.avis)}</textarea>
   <label>Répliques et phrases marquantes</label><textarea name="phrases" rows="3" placeholder="Une par ligne">${esc(o.phrases)}</textarea>
   <label>Photo du billet ou de l’affiche</label><input type="file" accept="image/*" id="photoSortie">${couvs[o.id]?`<img class="mini" src="${esc(couvs[o.id])}" alt="">`:''}
   <div class="actions"><button class="plein" type="submit">Enregistrer</button><button type="button" data-a="${id?'voirsortie':'fermer'}" data-v="${esc(id||'')}">Annuler</button></div>
  </form>`);
  majChampsType(o);
}
function majChampsType(o){
  const f=$('#formS');if(!f)return;const t=f.elements.type.value,L=LIB_TYPE[t];
  const val=k=>f.elements[k]?f.elements[k].value:(o?o[k]:'');
  const g=t===T_CONCERT?val('genreS')||'':'';
  $('#champsType').innerHTML=(t===T_CONCERT?`<label>Plus précisément</label><div class="puces" id="pGenreS">${GENRES_CONCERT.map(x=>`<button type="button" data-a="sgenre" data-v="${x}" class="${g===x?'on':''}">${x}</button>`).join('')}</div><input type="hidden" name="genreS" value="${esc(g)}">`:'')+['auteur','mise','distribution','lieu'].filter(k=>L[k]).map(k=>`<label>${L[k]}</label><input name="${k}" value="${esc(val(k)||'')}">`).join('');
}
async function enregistrerSortie(f){
  const d=Object.fromEntries(new FormData(f));
  if(!d.titre.trim()){alert('Indique au moins le titre.');return}
  const ancien=fSortieId?journal.find(x=>x.id===fSortieId):null;
  const livre=d.livre.trim()?livres.find(l=>norm(l.titre)===norm(d.livre)):null;
  const o=normaliserJ({...(ancien||{}),...d,kind:'sortie',id:fSortieId||undefined,avec:[...fAvec],coeur:!!d.coeur,livreId:livre?livre.id:'',ajouteLe:ancien?ancien.ajouteLe:Date.now()});
  for(const k of ['auteur','mise','distribution','lieu'])if(!(k in d))o[k]=ancien?ancien[k]:'';
  if(ancien)Object.assign(ancien,o);else journal.push(o);
  const cible=ancien||o;touchJ(cible);
  if(typeof fPhoto==='string')await setCouv(cible.id,fPhoto);
  sauver();afficher();voirSortie(cible.id);
}

/* ---- Répliques : rôles à apprendre ---- */
function vRoles(){
  const rs=filtreJ(roles()).sort((a,b)=>b.maj-a.maj);
  const intro=`<div class="intro"><b>Mes répliques</b> : un rôle, une scène, un poème à dire… Chaque réplique est rangée avec celle qui la précède (le « signal »), comme apprennent les comédiens. Tu peux coller le texte d’une scène entière : l’appli la découpe toute seule.</div>`;
  const nouv=`<div class="actions" style="margin:0 0 10px"><button class="plein" data-a="nvrole">+ Nouveau rôle</button></div>`;
  if(!rs.length)return intro+nouv;
  return intro+nouv+rs.map(r=>{const p=pctRole(r),ar=r.repliques.filter(x=>x.dernier==='rate').length;
    return `<button class="jrole" data-role="${esc(r.id)}"><span class="jrtete"><b>${esc(r.titre)||'Sans titre'}</b><em>${p} %</em></span><span class="jsous">${[r.personnage,r.scene,r.repliques.length+' réplique'+(r.repliques.length>1?'s':'')].filter(Boolean).map(esc).join(' · ')}${ar?` · <span class="jurgent">${ar} à revoir</span>`:''}</span><span class="jbarre"><i style="width:${p}%"></i></span></button>`}).join('');
}
function voirRole(id){
  const r=journal.find(x=>x.id===id);if(!r)return;const s=r.sortieId&&journal.find(x=>x.id===r.sortieId),l=r.livreId&&livres.find(x=>x.id===r.livreId);
  const ed=edRepl&&edRepl.id===id?edRepl:null;
  const ligne=(x,i)=>ed&&ed.i===i?formRepl(x):`<div class="repl"><div class="sig">${x.signal?`<small>${esc(x.signalQui||'Signal')}</small>${esc(x.signal)}`:'<small>Début</small><i>(pas de signal : c’est toi qui commences)</i>'}</div><div class="moi"><small>${esc(r.personnage||'Moi')}</small>${esc(x.texte)}</div><div class="replbas"><span class="${x.dernier==='su'?'ok':x.dernier==='rate'?'ko':''}">${x.dernier==='su'?'✔ sue':x.dernier==='rate'?'✘ à revoir':'pas encore travaillée'}</span><span><button class="mini" data-a="edrepl" data-v="${esc(id)}" data-i="${i}">Modifier</button> <button class="mini" data-a="suprepl" data-v="${esc(id)}" data-i="${i}">Supprimer</button></span></div></div>`;
  ouvrir(`<button data-a="fermer">← Retour</button>
   <p class="jtype" style="margin-top:16px;color:#7a2433">Rôle · ${pctRole(r)} % su</p><h2 style="margin-top:2px">${esc(r.titre)||'Sans titre'}</h2>
   <div class="auteur">${[r.personnage,r.auteur].filter(Boolean).map(esc).join(' · ')}</div>
   ${r.scene?`<p class="note">${esc(r.scene)}</p>`:''}${s?`<p><span class="lbl">Sortie liée</span> <a class="lien" style="display:inline" data-sortie="${esc(s.id)}">${esc(s.titre)}</a></p>`:''}${l?`<p><span class="lbl">Livre lié</span> <a class="lien" style="display:inline" data-id="${esc(l.id)}">${esc(l.titre)}</a></p>`:''}
   <div class="actions"><button class="plein" data-a="entrainer" data-v="${esc(id)}" ${r.repliques.length?'':'disabled'}>S’entraîner (${r.repliques.length})</button>${r.repliques.some(x=>x.dernier==='rate')?`<button data-a="entrainer" data-v="${esc(id)}" data-k="rate">Seulement les « à revoir »</button>`:''}</div>
   <h3>Répliques</h3>${r.repliques.map(ligne).join('')||'<p class="note">Aucune réplique pour l’instant.</p>'}
   ${ed&&ed.i===-1?formRepl({signalQui:'',signal:'',texte:''}):`<div class="actions"><button data-a="edrepl" data-v="${esc(id)}" data-i="-1">+ Ajouter une réplique</button><button data-a="collerscene" data-v="${esc(id)}">Coller une scène entière</button></div>`}
   <div id="zoneColler"></div>
   <div class="actions" style="margin-top:28px"><button data-a="modrole" data-v="${esc(id)}">Modifier le rôle</button>${r.repliques.some(x=>x.dernier)?`<button data-a="razrole" data-v="${esc(id)}">Remettre à zéro</button>`:''}<button class="danger" data-a="suprole" data-v="${esc(id)}">Supprimer le rôle</button></div>`);
}
let edRepl=null;
const formRepl=x=>`<div class="ed"><label style="margin-top:0">Réplique qui précède (le signal) — facultatif</label><div class="deux" style="grid-template-columns:1fr 2fr"><input id="rQui" placeholder="Personnage" value="${esc(x.signalQui)}"><input id="rSig" placeholder="Fin de sa réplique…" value="${esc(x.signal)}"></div><label>Ma réplique</label><textarea id="rTxt" rows="4">${esc(x.texte)}</textarea><div class="actions"><button class="plein" data-a="okrepl">Enregistrer</button><button data-a="annulrepl">Annuler</button></div></div>`;
function editerRole(id,pre={}){
  const r=id?journal.find(x=>x.id===id):normaliserJ({kind:'role',...pre});fRoleId=id||'';
  const so=sorties();
  ouvrir(`<h2 style="font-size:28px">${id?'Modifier le rôle':'Nouveau rôle'}</h2><form id="formR">
   <label>Œuvre (pièce, film, poème…) *</label><input name="titre" required value="${esc(r.titre)}">
   <div class="deux"><div><label>Auteur</label><input name="auteur" value="${esc(r.auteur)}"></div><div><label>Mon personnage</label><input name="personnage" value="${esc(r.personnage)}" placeholder="Ex. CYRANO"></div></div>
   <label>Passage (acte, scène…)</label><input name="scene" value="${esc(r.scene)}" placeholder="Ex. Acte I, scène 4">
   <label>Lier à une sortie (facultatif)</label><select name="sortieId"><option value="">—</option>${so.map(s=>`<option value="${esc(s.id)}" ${s.id===r.sortieId?'selected':''}>${esc(s.titre)}${s.date?' ('+dateFr(s.date)+')':''}</option>`).join('')}</select>
   <label>Lier à un livre (facultatif)</label><input name="livre" list="dlLivresR" value="${esc((livres.find(l=>l.id===r.livreId)||{}).titre||'')}"><datalist id="dlLivresR">${livres.map(l=>`<option value="${esc(l.titre)}">${esc(l.auteur)}</option>`).join('')}</datalist>
   <div class="actions"><button class="plein" type="submit">Enregistrer</button><button type="button" data-a="${id?'voirrole':'fermer'}" data-v="${esc(id||'')}">Annuler</button></div></form>`);
}
function enregistrerRole(f){
  const d=Object.fromEntries(new FormData(f));if(!d.titre.trim()){alert('Indique au moins l’œuvre.');return}
  const ancien=fRoleId?journal.find(x=>x.id===fRoleId):null,livre=d.livre.trim()?livres.find(l=>norm(l.titre)===norm(d.livre)):null;
  const o=normaliserJ({...(ancien||{}),...d,kind:'role',id:fRoleId||undefined,livreId:livre?livre.id:'',repliques:ancien?ancien.repliques:[]});
  if(ancien)Object.assign(ancien,o);else journal.push(o);const c=ancien||o;touchJ(c);sauver();afficher();voirRole(c.id);
}
/* Découpe un texte collé : chaque réplique commence par le nom du personnage en majuscules (« CYRANO. », « CYRANO : »)
   ou par « Nom : ». Les répliques du personnage choisi deviennent des couples signal / réplique. */
function decouperScene(txt,perso){
  const blocs=[];let cur=null;
  const MAJ="A-ZÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŒÆ";
  const reMaj=new RegExp(`^([${MAJ}][${MAJ}'’\\- ]{1,40}?)\\s*(?:,\\s*([^.:]{1,80}?))?\\s*(?:[.:—–]\\s*(.*))?$`);
  const reNom=/^([A-ZÀÂÇÉÈÊÎÔÛ][a-zàâäçéèêëîïôöùûüœ'’\-]+(?: [A-ZÀÂÇÉÈÊÎÔÛa-z][a-zàâäçéèêëîïôöùûüœ'’\-]+)?)\s*:\s*(.*)$/;
  for(const brut of txt.replace(/\r/g,'').split('\n')){
    const l=brut.trim();if(!l){continue}
    let m=l.match(reMaj),qui=null,texte='';
    if(m&&/[A-ZÀ-Þ]{2}/.test(m[1])&&m[1]===m[1].toUpperCase()){qui=m[1].trim();texte=(m[2]?'('+m[2].trim()+') ':'')+(m[3]||'').trim()}
    else if((m=l.match(reNom))){qui=m[1].trim();texte=m[2].trim()}
    if(qui){cur={qui,texte:texte.trim()};blocs.push(cur)}
    else if(cur)cur.texte+=(cur.texte?(/^\([^)]*\)$/.test(cur.texte)?' ':'\n'):'')+l;
  }
  const p=norm(perso);
  const repl=[];
  if(p)blocs.forEach((b,i)=>{if(norm(b.qui)===p||norm(b.qui).startsWith(p)){const prev=blocs[i-1];repl.push({signalQui:prev?prev.qui:'',signal:prev?prev.texte:'',texte:b.texte})}});
  return {blocs,repl};
}
/* ---- entraînement ---- */
let ent=null;
function entrainer(id,seulRate){
  const r=journal.find(x=>x.id===id);let ordre=r.repliques.map((x,i)=>i);if(seulRate)ordre=ordre.filter(i=>r.repliques[i].dernier==='rate');
  ent={id,ordre,k:0,mots:0,revele:false,su:0,rate:0};carteEnt();
}
function carteEnt(){
  const r=journal.find(x=>x.id===ent.id);
  if(ent.k>=ent.ordre.length){ouvrir(`<div class="entr fin"><h2>Séance terminée</h2><p>${ent.su} sue${ent.su>1?'s':''} · ${ent.rate} à revoir</p><p class="note">Le rôle est maintenant à ${pctRole(r)} %.</p><div class="actions">${ent.rate?`<button class="plein" data-a="entrainer" data-v="${esc(r.id)}" data-k="rate">Reprendre les « à revoir »</button>`:''}<button data-a="voirrole" data-v="${esc(r.id)}">Retour au rôle</button></div></div>`);F_.classList.add('sombre');return}
  const x=r.repliques[ent.ordre[ent.k]],md=x.texte.match(/^(\([^)]*\)\s*)([\s\S]*)$/),dida=md?md[1]:'',corps=md?md[2]:x.texte,mots=corps.split(/(\s+)/),vis=dida+(ent.revele?corps:mots.slice(0,ent.mots*2).join(''));
  ouvrir(`<div class="entr"><div class="entete"><button data-a="voirrole" data-v="${esc(r.id)}">✕ Arrêter</button><span>Réplique ${ent.k+1} / ${ent.ordre.length}</span></div>
   <div class="prog"><i style="width:${Math.round(ent.k/ent.ordre.length*100)}%"></i></div>
   <p class="jtype">${esc(r.titre)}${r.scene?' · '+esc(r.scene):''}</p>
   <div class="sig"><small>${esc(x.signalQui||'Début')}</small>${x.signal?esc(x.signal):'<i>C’est toi qui commences.</i>'}</div>
   <div class="moi"><small>${esc(r.personnage||'Moi')} — à toi</small><p>${esc(vis)}${ent.revele||ent.mots*2>=mots.length?'':' <span class="cache"></span>'}</p>${ent.revele?'':'<p class="note">Dis ta réplique à voix haute, puis vérifie. « Un indice » dévoile le mot suivant.</p>'}</div>
   ${ent.revele?`<div class="deux"><button class="ko" data-a="entres" data-v="rate">✘ À revoir</button><button class="ok" data-a="entres" data-v="su">✔ Je savais</button></div>`:`<div class="deux"><button data-a="entindice">Un indice</button><button class="plein" data-a="entrevele">Révéler</button></div>`}</div>`);
  F_.classList.add('sombre');
}

document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='formS'){enregistrerSortie(e.target);return}
  if(e.target.id==='formR'){enregistrerRole(e.target);return}
  const st=e.target.elements.statut.value;
  const dejaOk=st==='Lu'?fLectures>0:st==='En cours'?fEncours>0:true;
  if((st==='Lu'||st==='En cours')&&!fLuPar.size&&!dejaOk){$('#msglecteur').textContent='Indique qui '+(st==='Lu'?'a lu':'lit')+' ce livre : choisis un prénom (ou « Autre personne ») avant d’enregistrer.';focusChamp('luPar');return}
  const r=enregistrer(e.target);if(!r)return;
  const fin=async()=>{if(couvForm===null)await delCouv(r.l.id);else if(typeof couvForm==='string')await setCouv(r.l.id,couvForm);sauver();afficher();if(retourInv){const f=retourInv;retourInv=null;F_.close();f();return}voir(r.l.id)};fin();
});
for(const d of [F_,$('#connexion')])d.addEventListener('click',e=>{if(e.target!==d)return;if(d===F_&&($('#form')||$('#formS')||$('#formR'))&&formModifie&&!confirm('Fermer sans enregistrer les modifications ?'))return;d.close()});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#form,#formS,#formR'))formModifie=true},true);
F_.addEventListener('close',()=>{F_.classList.remove('sombre','memoire');memSess=null;memColler=null;edRepl=null;if(edition)fermerEdition();if(invChoix){const f=invChoix;invChoix=null;f({k:'fin'})}if(retourInv){const f=retourInv;retourInv=null;f()}afficher()});
$('#ajouter').onclick=()=>{if(vue==='journal'){if(jmode==='roles')editerRole();else editerSortie()}else editer()};
$('#scanbtn').onclick=verifier;
$('#sync').onclick=()=>{if(!enLigne())alert('Non synchronisé\n\nTes livres sont enregistrés uniquement dans ce navigateur, sur cet appareil. L’appli fonctionne normalement.\n\nPour les retrouver sur un autre appareil et les partager avec l’autre lecteur, il faudra brancher la base en ligne (étapes Supabase du guide). Tant que ce n’est pas fait, pense à utiliser « Sauvegarder (fichier) » de temps en temps.');else if(etatSync==='login')ouvrirConnexion();else if(etatSync==='erreur'){alert('La base en ligne a refusé la demande.\n\nDétail technique : '+erreurSync+'\n\nEnvoie ce message à Claude.');synchroniser()}else synchroniser()};
addEventListener('resize',()=>{bandeau()});
addEventListener('online',()=>synchroniser());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)synchroniser()});

/* ============ Démarrage ============ */
charger();afficher();bandeau();
chargerCouv().then(()=>{afficher();bandeau()});
navigator.storage?.persist?.();
/* nouvelle version prête : on recharge dès qu'aucune fenêtre n'est ouverte (pour ne jamais perdre une saisie) */
if('serviceWorker' in navigator){
  const avait=!!navigator.serviceWorker.controller;let attend=false;
  const recharger=()=>{if(attend&&!document.querySelector('dialog[open]')){attend=false;location.reload()}};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(avait){attend=true;recharger()}});
  for(const d of $$('dialog'))d.addEventListener('close',()=>setTimeout(recharger,1500));
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{});
}
if(enLigne()){if(session)synchroniser();else ouvrirConnexion()}
