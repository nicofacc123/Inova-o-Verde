
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  getDocs,
  getDoc,
  doc,
  setDoc,
  deleteDoc,
  runTransaction,
  where,
  writeBatch,
  Timestamp,
  limit,
  getDocFromServer,
  getDocsFromServer,
  documentId,
  startAfter
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";

// --- Configuração do Firebase ---
const firebaseConfig = {
  apiKey: "AIzaSyAiBmXnCxsFyWEvJxE5LZydQSvCahoWRn0",
  authDomain: "inovacaoverde-8dec8.firebaseapp.com",
  projectId: "inovacaoverde-8dec8",
  storageBucket: "inovacaoverde-8dec8.firebasestorage.app",
  messagingSenderId: "673592779541",
  appId: "1:673592779541:web:b03bf46dba419c180bbf1c",
  measurementId: "G-P4PW6FNLDT"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
auth.languageCode = "pt-BR";
let ivBlockOwner='', ivBlockOut=new Set(), ivBlockIn=new Set(), ivBlockStops=[], ivBlockReady=false, ivBlockError=false, ivBlockEpoch=0, ivBlockBusy=false;
function ivBlocked(uid){return Boolean(uid && auth.currentUser?.uid===ivBlockOwner && (ivBlockOut.has(uid)||ivBlockIn.has(uid)));}


const ADMIN_LOGIN_MAP = {
  "NV-R9Y8J9": { email: "admin.nicolas@inovacaoverde.app", nome: "Nícolas" },
  "RL-RLXVN9": { email: "admin.rillary@inovacaoverde.app", nome: "Rillary" },
  "IS-V58L38": { email: "admin.ismael@inovacaoverde.app", nome: "Ismael" }
};
const ADMIN_EMAILS = new Set(
  Object.values(ADMIN_LOGIN_MAP).map(admin => admin.email.toLowerCase())
);
let ivAdminAuthorizedUid = '';
async function ivConfirmAdmin(usuario, propagarErro = false) {
  const uid = usuario?.uid || '';
  if (!uid || !ADMIN_EMAILS.has(String(usuario.email || '').toLowerCase())) return false;
  let timer;
  try {
    const prazo = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error(), {code: 'unavailable'})), 10000);
    });
    const role = await Promise.race([getDocFromServer(doc(db, 'adminRoles', uid)), prazo]);
    if (auth.currentUser?.uid !== uid) return false;
    ivAdminAuthorizedUid = role.exists() && role.data().enabled === true ? uid : '';
    return ivAdminAuthorizedUid === uid;
  } catch (erro) {
    if (auth.currentUser?.uid === uid) ivAdminAuthorizedUid = '';
    if (propagarErro) throw erro;
    return false;
  } finally {
    clearTimeout(timer);
  }
}
function obterAdminAtual(usuario = auth.currentUser) {
  if (!usuario?.email || usuario.uid !== ivAdminAuthorizedUid) return null;
  const email = usuario.email.toLowerCase();
  if (!ADMIN_EMAILS.has(email)) return null;
  const entrada = Object.entries(ADMIN_LOGIN_MAP)
    .find(([, admin]) => admin.email.toLowerCase() === email);
  if (!entrada) return null;
  return { id: entrada[0], ...entrada[1], uid: usuario.uid };
}
function usuarioEhAdmin(usuario = auth.currentUser) {
  return Boolean(obterAdminAtual(usuario));
}

// --- Referências da interface ---
const areaAuth = document.getElementById("area-auth");
const painelCadastro = document.getElementById("painel-cadastro");
const painelLogin = document.getElementById("painel-login");
const tabCadastro = document.getElementById("tab-cadastro");
const tabLogin = document.getElementById("tab-login");
const usuarioLogado = document.getElementById("usuario-logado");
const publicacaoLauncher = document.getElementById("publicacao-launcher");
const btnPublicacaoPlus = document.getElementById("btn-publicacao-plus");
const btnCancelarPublicacao = document.getElementById("btn-cancelar-publicacao");
const criarPublicacao = document.getElementById("criar-publicacao");
const composer = criarPublicacao.querySelector(".composer");
const formPublicacao = document.getElementById("form-publicacao");
const postTitulo = document.getElementById("post-titulo");
const composerAvatar = document.getElementById("composer-avatar");
const composerName = document.getElementById("composer-name");
const composerError = document.getElementById("composer-error");
const composerAddImage = document.getElementById("composer-add-image");
const mobileCreate = document.getElementById("mobile-create-post");
let composerOwner = null;
let composerFocus = null;
let composerFotos = [];
let composerBackground = [];
const composerMobile = window.matchMedia("(max-width: 860px)");
const nomeUsuario = document.getElementById("nome-usuario");
const mensagem = document.getElementById("comunidade-mensagem");
const feed = document.getElementById("feed-comunidade");
const postTexto = document.getElementById("post-texto");
const contadorTexto = document.getElementById("contador-texto");
const btnPublicar = document.getElementById("btn-publicar");
const cadastroErro = document.getElementById("cadastro-erro");
const loginErro = document.getElementById("login-erro");
const postImagemInput = document.getElementById("post-imagem");
const postImagemPreview = document.getElementById("post-imagem-preview");
const postImagemLista = document.getElementById("post-imagem-lista");
const postImagemContador = document.getElementById("post-imagem-contador");
const notificacoesWrap = document.getElementById("notificacoes-wrap");
const notificacoesBotao = document.getElementById("notificacoes-botao");
const notificacoesBadge = document.getElementById("notificacoes-badge");
const notificacoesPainel = document.getElementById("notificacoes-painel");
const notificacoesLista = document.getElementById("notificacoes-lista");
const notificacoesMarcarLidas = document.getElementById("notificacoes-marcar-lidas");
const perfilAtalho = document.getElementById("perfil-atalho");
const perfilAtalhoImg = document.getElementById("perfil-atalho-img");
const perfilAtalhoInicial = document.getElementById("perfil-atalho-inicial");
const perfilDeslogado = document.getElementById("perfil-deslogado");
const perfilConteudo = document.getElementById("perfil-conteudo");
const perfilIrLogin = document.getElementById("perfil-ir-login");
const perfilFotoAtual = document.getElementById("perfil-foto-atual");
const perfilInicialGrande = document.getElementById("perfil-inicial-grande");
const perfilNomeExibicao = document.getElementById("perfil-nome-exibicao");
const perfilUsernameExibicao = document.getElementById("perfil-username-exibicao");
const perfilEmail = document.getElementById("perfil-email");
const perfilSeloAdmin = document.getElementById("perfil-selo-admin");
const formPerfil = document.getElementById("form-perfil");
const perfilNomeInput = document.getElementById("perfil-nome");
const perfilUsuarioInput = document.getElementById("perfil-usuario");
const perfilFotoInput = document.getElementById("perfil-foto-input");
const perfilEditor = document.getElementById("perfil-editor");
const perfilEditar = document.getElementById("perfil-editar");
const perfilAviso = document.getElementById("perfil-aviso");
const perfilAdmin = document.getElementById("perfil-admin");
let perfilEdicaoBase = null;
let perfilFotoVersao = 0;
let perfilFotoProcessando = false;
let perfilSalvando = false;
let ivCoverDraft, ivCoverBusy = false, ivCoverToken = 0;
const ivCoverCache = new Map();
const ivField = id => document.getElementById(id);
function ivNewsLink(value) {
  if (typeof value !== 'string' || value.length > 500 || /\s/.test(value)) return '';
  try { const url = new URL(value); return ['https:','http:'].includes(url.protocol) && url.hostname && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
function ivProfileLinkValue(value) {
  const text = String(value || '').trim();
  if (!text || text.length > 200 || /\s/.test(text)) return '';
  try { const url = new URL(text); return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
function ivRenderDetails(prefix, perfil) {
  const el = ivField(`iv-${prefix}-details`); if (!el) return;
  const bio = el.querySelector('.iv-profile-bio'), link = el.querySelector('.iv-profile-link');
  bio.textContent = String(perfil?.bio || '').slice(0,150); bio.hidden = !bio.textContent;
  const url = ivProfileLinkValue(perfil?.link); link.hidden = !url; link.removeAttribute('href'); link.textContent = '';
  if (url) { link.href = url; link.textContent = url.replace(/^https:\/\//,'').replace(/\/$/,''); }
  el.hidden = bio.hidden && link.hidden;
}
function ivCoverImage(el, data) {
  if (!el) return;
  const img = el.querySelector('img'), svg = el.querySelector('svg');
  const valid = typeof data === 'string' && data.length <= 120000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data);
  img.hidden = !valid; svg.style.display = valid ? 'none' : '';
  if (valid) img.src = data; else img.removeAttribute('src');
}
function ivFetchCover(uid, version) {
  if (!uid || !version) return Promise.resolve('');
  const cached = ivCoverCache.get(uid);
  if (cached?.version === version) return cached.promise;
  const promise = getDoc(doc(db,'capasPerfis',uid)).then(snap => snap.exists() && snap.data().versao === version ? snap.data().imagem : '').catch(err=>{ console.warn('Não foi possível carregar capa:',err); if (ivCoverCache.get(uid)?.version === version) ivCoverCache.delete(uid); return ''; });
  if (ivCoverCache.size >= 24) ivCoverCache.delete(ivCoverCache.keys().next().value);
  ivCoverCache.set(uid,{version,promise}); return promise;
}
function ivShowCover(prefix, uid, version) {
  const el = ivField(`iv-${prefix}-banner`); if (!el) return;
  const key = `${uid || ''}:${version || ''}`;
  if (el.dataset.coverKey === key) return;
  el.dataset.coverKey = key; ivCoverImage(el,'');
  if (version) ivFetchCover(uid,version).then(data=>{ if(el.dataset.coverKey === key) ivCoverImage(el,data); });
}
function ivProfileSaveState() { const busy = perfilSalvando || perfilFotoProcessando || ivCoverBusy; btnSalvarPerfil.disabled = busy; ivField('iv-editor-mobile-save').disabled = busy; ivField('iv-editor-mobile-save').textContent = perfilSalvando ? 'Salvando…' : 'Salvar'; }
function ivEditorViewport() { if(!perfilEditor.open) return; const vv=window.visualViewport; perfilEditor.style.setProperty('--iv-editor-height', `${Math.floor(vv?.height || innerHeight)}px`); perfilEditor.style.setProperty('--iv-editor-top', `${Math.max(0, vv?.offsetTop || 0)}px`); }
window.visualViewport?.addEventListener('resize',ivEditorViewport,{passive:true});
window.visualViewport?.addEventListener('scroll',ivEditorViewport,{passive:true});
function ivEditorCoverResetState() { ivField('iv-cover-reset').hidden = !(ivCoverDraft === undefined ? perfilEdicaoBase?.capaVersao : ivCoverDraft); }
function ivUpdateBioCount() { ivField('iv-bio-count').textContent = `${ivField('iv-profile-bio').value.length}/150`; }
function ivEditorExtrasChanged() {
  return ivCoverBusy || ivCoverDraft !== undefined || ['bio','link'].some((key)=>ivField('iv-profile-'+key).value !== (perfilEdicaoBase?.[key] || ''));
}
function ivLoadEditorExtras(perfil, uid) {
  ivCoverDraft = undefined; ivCoverBusy = false; const token = ++ivCoverToken; perfilEdicaoBase.capaVersao=perfil?.capaVersao || ''; ivEditorCoverResetState();
  for (const [key,value] of Object.entries({bio:perfil?.bio,link:perfil?.link})) { const input=ivField('iv-profile-'+key); input.value = value || ''; perfilEdicaoBase[key]=input.value; }
  ivUpdateBioCount(); ivField('iv-cover-file').value=''; ivCoverImage(ivField('iv-editor-banner'),'');
  if (perfil?.capaVersao) ivFetchCover(uid,perfil.capaVersao).then(data=>{if(token===ivCoverToken && ivCoverDraft===undefined && perfilEditor.open) ivCoverImage(ivField('iv-editor-banner'),data);});
}
function ivResetEditorExtras() { ++ivCoverToken; ivCoverBusy=false; ivCoverDraft=undefined; ivField('iv-cover-file').value=''; }
async function ivCompressCover(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || !file.size || file.size > LIMITE_ARQUIVO_ORIGINAL) throw new Error('Escolha uma foto JPG, PNG ou WebP de até 12 MB.');
  const img = await carregarImagem(await lerArquivoComoDataURL(file));
  const w=img.naturalWidth,h=img.naturalHeight, ratio=960/280, sw=Math.min(w,h*ratio), sh=sw/ratio;
  const canvas=document.createElement('canvas'); canvas.width=960;canvas.height=280;
  const ctx=canvas.getContext('2d',{alpha:false}); if(!ctx) throw new Error('Não foi possível preparar a capa.');
  for (let i=0;i<12;i++) {ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,(w-sw)/2,(h-sh)/2,sw,sh,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/jpeg',Math.max(.42,.84-i*.06));if(data.length<=120000)return data;if(i===6){canvas.width=720;canvas.height=210;}}
  throw new Error('A capa ficou muito grande. Escolha outra imagem.');
}

const perfilFotoPreviewImg = document.getElementById("perfil-foto-preview-img");
const perfilRemoverFoto = document.getElementById("perfil-remover-foto");
const btnSalvarPerfil = document.getElementById("btn-salvar-perfil");
const perfilMensagem = document.getElementById("perfil-mensagem");
const cadastroUsuarioInput = document.getElementById("cadastro-nome");
function forcarUsernameMinusculo(input) {
  if (!input) return;
  input.addEventListener("input", () => {
    const inicio = input.selectionStart;
    const fim = input.selectionEnd;
    const valorMinusculo = input.value.toLowerCase();
    if (input.value !== valorMinusculo) {
      input.value = valorMinusculo;
      try {
        input.setSelectionRange(inicio, fim);
      } catch {}
    }
  });
}
forcarUsernameMinusculo(cadastroUsuarioInput);
forcarUsernameMinusculo(perfilUsuarioInput);

// --- Estado e ciclo de vida da comunidade ---
let ordenacaoAtual = "recentes";
let postsSalvos = [];
const ivPrivateSettings={uid:'',busy:false,epoch:0};
const unsubscribeReacoes = new Map();
const unsubscribeContagemComentarios = new Map();
const cardsPorPost = new Map();
const carregamentosComentarios = new Map();
let postsCarregados = false;
const estatisticasPosts = new Map();
const comentariosAbertos = new Map();
const comentariosPrincipaisPorPost = new Map();
const respostasPorComentario = new Map();
const versaoContagemComentarios = new Map();
let renderPostsRaf = 0;
let reordenarCardsRaf = 0;
const perfisUsuarios = new Map();
let perfilAtual = null;
let fotoPerfilPendente = undefined;
let notificacoesAtuais = [];
let followNotifications = [];
const ivRequests = {uid:'',epoch:0,stops:[],in:new Map(),out:new Map(),ready:{in:false,out:false},error:{in:false,out:false},busy:new Set(),tab:'in'};
const ivNotifyKeys = ['likes','comments','mentions','followers','stories'];
const ivNotifyTypes = Object.freeze({curtida_post:'likes',curtida_comentario:'likes',curtida_resposta:'likes',comentario_post:'comments',resposta_comentario:'comments',mencao:'mentions',mencao_story:'mentions',novo_seguidor:'followers',solicitacao_aceita:'followers',curtida_story:'stories'});
const ivNotifyDefaults = () => Object.fromEntries(ivNotifyKeys.map(key=>[key,true]));
const ivNotify = {uid:'',epoch:0,stop:null,ready:false,busy:false,error:false,values:ivNotifyDefaults()};
function ivNotifyVisible(item){
  if(!auth.currentUser || ivNotify.uid!==auth.currentUser.uid)return false;
  if(item.tipo==='aviso_admin')return true;
  if(!ivNotify.ready)return false;
  const key=ivNotifyTypes[item.tipo];
  return !ivBlocked(item.atorUid) && (!ivNotifyKeys.includes(key)||ivNotify.values[key]!==false);
}

let stopFollowNotifications = null;
let unsubscribeNotificacoes = null;
const unsubscribeCurtidasItens = new Map();
const adminUidsPublicos = new Set();

function executarQuandoLivre(callback) {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => callback(), { timeout: 700 });
    return;
  }
  window.setTimeout(callback, 40);
}
function proximoFrame() {
  return new Promise(resolve => {
    window.requestAnimationFrame(() => resolve());
  });
}
function agendarRenderPosts() {
  if (renderPostsRaf || !postsCarregados) return;
  // Visitantes não precisam montar o feed enquanto navegam pelas outras páginas.
  if (!document.getElementById("comunidade")?.classList.contains("active") && !usuarioEhAdmin()) return;
  renderPostsRaf = window.requestAnimationFrame(() => {
    renderPostsRaf = 0;
    renderizarPosts();
  });
}
function agendarReordenacao() {
  if (ordenacaoAtual === "recentes" || reordenarCardsRaf) return;
  reordenarCardsRaf = window.requestAnimationFrame(() => {
    reordenarCardsRaf = 0;
    reordenarCards();
  });
}
function chaveResposta(postId, comentarioId) {
  return `${postId}:${comentarioId}`;
}
function uidEhAdminPublico(uid) {
  return Boolean(uid && adminUidsPublicos.has(String(uid)));
}
function criarSeloVerificado() {
  const selo = document.createElement("img");
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#1D9BF0" d="M12 1.8l2.07 1.75 2.69-.2 1.04 2.5 2.38 1.27-.6 2.63L21 12l-1.42 2.25.6 2.63-2.38 1.27-1.04 2.5-2.69-.2L12 22.2l-2.07-1.75-2.69.2-1.04-2.5-2.38-1.27.6-2.63L3 12l1.42-2.25-.6-2.63L6.2 5.85l1.04-2.5 2.69.2L12 1.8z"/><path fill="#fff" d="M10.55 16.3 6.9 12.65l1.45-1.45 2.2 2.2 5.1-5.1 1.45 1.45-6.55 6.55z"/></svg>';
  selo.src = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  selo.className = "selo-admin-verificado";
  selo.alt = "Verificado";
  selo.title = "Administrador verificado";
  return selo;
}
function criarNomeComSelo(nome, verificado = false, tag = "span") {
  const linha = document.createElement(tag);
  linha.className = "nome-com-verificado";
  const texto = document.createElement("span");
  texto.textContent = nome || "Usuário";
  linha.appendChild(texto);
  if (verificado) {
    linha.appendChild(criarSeloVerificado());
  }
  return linha;
}

// --- Perfis e identidade ---
function normalizarUsername(valor) {
  return String(valor || "").trim().toLowerCase();
}
function usernameValido(valor) {
  return /^[a-z0-9._-]{3,24}$/.test(String(valor || "").trim());
}
function usernameReservadoParaAdmin(usernameKey) {
  return ["nicolas", "rillary", "ismael"].includes(usernameKey);
}
function obterPerfil(uid) {
  return uid ? (perfisUsuarios.get(String(uid)) || null) : null;
}
function obterNomePorUid(uid, fallback = "Usuário") {
  const perfil = obterPerfil(uid);
  return perfil?.nome || perfil?.username || fallback || "Usuário";
}
function obterUsernamePorUid(uid, fallback = "") {
  const perfil = obterPerfil(uid);
  return perfil?.username || fallback || "";
}
function obterFotoPorUid(uid) {
  return obterPerfil(uid)?.foto || "";
}
function obterNomePerfilAtual() {
  return perfilAtual?.nome || perfilAtual?.username || auth.currentUser?.displayName || "Usuário";
}
function obterUsernameAtual() {
  return perfilAtual?.username || "";
}
function aplicarAvatar(container, uid, fallbackNome = "Usuário") {
  if (!container) return;
  container.replaceChildren();
  const foto = obterFotoPorUid(uid);
  if (foto) {
    const img = document.createElement("img");
    img.src = foto;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    container.appendChild(img);
    container.classList.add("tem-foto");
  } else {
    container.classList.remove("tem-foto");
    container.textContent = (obterNomePorUid(uid, fallbackNome).charAt(0) || "U").toUpperCase();
  }
}
function definirImagemOuInicial(img, inicial, foto, nome = "Usuário") {
  if (!img || !inicial) return;
  if (foto) {
    img.src = foto;
    img.hidden = false;
    inicial.hidden = true;
  } else {
    img.removeAttribute("src");
    img.hidden = true;
    inicial.hidden = false;
    inicial.textContent = (String(nome || "U").charAt(0) || "U").toUpperCase();
  }
}
function mensagemPerfil(texto = "", tipo = "") {
  if (!perfilMensagem) return;
  perfilMensagem.textContent = texto;
  perfilMensagem.className = `perfil-mensagem${tipo ? ` perfil-mensagem-${tipo}` : ""}`;
}
async function salvarPerfilNoFirestore(usuario, nomePerfil, username, foto, extras = null) {
  if (!usuario) throw new Error("Faça login novamente.");
  const nomeLimpo = String(nomePerfil || "").trim();
  const usernameLimpo = normalizarUsername(username);
  const usernameKey = usernameLimpo;
  if (!nomeLimpo || nomeLimpo.length > 40) {
    const erro = new Error("Digite um nome de perfil com até 40 caracteres.");
    erro.codigoPerfil = "nome-invalido";
    throw erro;
  }
  if (!usernameValido(usernameLimpo)) {
    const erro = new Error("Use de 3 a 24 caracteres, somente letras minúsculas, números, ponto, _ ou -.");
    erro.codigoPerfil = "username-invalido";
    throw erro;
  }
  if (usernameReservadoParaAdmin(usernameKey) && !usuarioEhAdmin(usuario)) {
    const erro = new Error("Esse nome de usuário está reservado.");
    erro.codigoPerfil = "username-reservado";
    throw erro;
  }
  const coverVersion = extras?.capa ? doc(collection(db,'capasPerfis')).id : '';
  const usuarioRef = doc(db, "usuarios", usuario.uid);
  const novoUsernameRef = doc(db, "usernames", usernameKey);
  await runTransaction(db, async transaction => {
    const usuarioSnap = await transaction.get(usuarioRef);
    const usernameSnap = await transaction.get(novoUsernameRef);
    const perfilAnterior = usuarioSnap.exists() ? usuarioSnap.data() : null;
    const usernameKeyAnterior = perfilAnterior?.usernameKey || "";
    let usernameAnteriorRef = null;
    let usernameAnteriorSnap = null;
    if (usernameKeyAnterior && usernameKeyAnterior !== usernameKey) {
      usernameAnteriorRef = doc(db, "usernames", usernameKeyAnterior);
      usernameAnteriorSnap = await transaction.get(usernameAnteriorRef);
    }
    if (usernameSnap.exists() && usernameSnap.data()?.uid !== usuario.uid) {
      const erro = new Error("Esse nome de usuário já está em uso.");
      erro.codigoPerfil = "username-em-uso";
      throw erro;
    }
    if (!usernameSnap.exists()) {
      transaction.set(novoUsernameRef, {
        uid: usuario.uid,
        criadoEm: serverTimestamp()
      });
    }
    const dadosPerfil = {
      nome: nomeLimpo,
      username: usernameLimpo,
      usernameKey,
      foto: String(foto || ""),
      atualizadoEm: serverTimestamp()
    };
    if (!usuarioSnap.exists()) {
      dadosPerfil.criadoEm = serverTimestamp();
    }
    if (extras) {
      Object.assign(dadosPerfil,{bio:extras.bio,interesses:'',link:extras.link});
      if (extras.capa !== undefined) {
        dadosPerfil.capaVersao = coverVersion;
        const refCapa=doc(db,'capasPerfis',usuario.uid);
        if (extras.capa) transaction.set(refCapa,{versao:coverVersion,imagem:extras.capa});
        else transaction.delete(refCapa);
      }
    }
    transaction.set(usuarioRef, dadosPerfil, { merge: true });
    if (
      usernameAnteriorRef &&
      usernameAnteriorSnap?.exists() &&
      usernameAnteriorSnap.data()?.uid === usuario.uid
    ) {
      transaction.delete(usernameAnteriorRef);
    }
  });
  await updateProfile(usuario, { displayName: nomeLimpo });
  return {
    nome: nomeLimpo,
    username: usernameLimpo,
    usernameKey,
    foto: String(foto || "")
  };
}
async function garantirPerfilAdmin(usuario) {
  const admin = obterAdminAtual(usuario);
  if (!admin || !usuario) return null;
  const base = admin.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9._-]/g, "");
  for (const candidato of [base, `${base}.admin`]) {
    try {
      await salvarPerfilNoFirestore(usuario, admin.nome, candidato, "");
      const snap = await getDoc(doc(db, "usuarios", usuario.uid));
      return snap.exists() ? { uid: usuario.uid, ...snap.data() } : null;
    } catch (erro) {
      if (erro?.codigoPerfil !== "username-em-uso") throw erro;
    }
  }
  return null;
}
async function carregarPerfilAtual(usuario) {
  perfilAtual = null;
  fotoPerfilPendente = undefined;
  if (!usuario) {
    atualizarInterfacePerfil(null);
    return;
  }
  try {
    let snap = await getDoc(doc(db, "usuarios", usuario.uid));
    if (!snap.exists() && usuarioEhAdmin(usuario)) {
      await garantirPerfilAdmin(usuario);
      snap = await getDoc(doc(db, "usuarios", usuario.uid));
    }
    if (snap.exists()) {
      perfilAtual = { uid: usuario.uid, ...snap.data() };
      perfisUsuarios.set(usuario.uid, perfilAtual);
    }
  } catch (erro) {
    console.error("Erro ao carregar perfil:", erro);
  }
  atualizarInterfacePerfil(usuario);
}
function atualizarInterfacePerfil(usuario = auth.currentUser) {
  const logado = Boolean(usuario);
  if (perfilAtalho) perfilAtalho.hidden = !logado;
  if (notificacoesWrap) {
    notificacoesWrap.hidden = !logado;
    notificacoesWrap.style.display = logado ? "block" : "none";
  }
  if (perfilDeslogado) perfilDeslogado.hidden = logado;
  if (perfilConteudo) perfilConteudo.hidden = !logado;
  if (!logado) {
    fecharEditorPerfil(true);
    ivSettingsIdentity(null);
    atualizarAtividadesPerfil();
    if (perfilAtalhoImg) perfilAtalhoImg.hidden = true;
    if (perfilAtalhoInicial) {
      perfilAtalhoInicial.hidden = false;
      perfilAtalhoInicial.textContent = "U";
    }
    return;
  }
  const perfil = perfilAtual || obterPerfil(usuario.uid);
  const nome = perfil?.nome || perfil?.username || usuario.displayName || "Usuário";
  const username = perfil?.username || "";
  const foto = perfil?.foto || "";
  definirImagemOuInicial(perfilAtalhoImg, perfilAtalhoInicial, foto, nome);
  definirImagemOuInicial(document.getElementById("mobile-community-avatar-img"), document.getElementById("mobile-community-avatar-initial"), foto, nome);
  definirImagemOuInicial(perfilFotoAtual, perfilInicialGrande, foto, nome);
  window.ivStoriesSyncProfile?.();
  ivRenderDetails('own',perfil); ivShowCover('own',usuario.uid,perfil?.capaVersao);
  if (perfilNomeExibicao) perfilNomeExibicao.textContent = nome;
  if (perfilUsernameExibicao) {
    perfilUsernameExibicao.textContent = username ? `@${username}` : "@usuario";
  }
  if (perfilEmail) perfilEmail.textContent = usuario.email || "";
  ivSettingsIdentity(usuario, nome, username, foto);
  if (!perfilEditor.open) {
    perfilNomeInput.value = nome;
    perfilUsuarioInput.value = username;
  }
  perfilAdmin.hidden = !usuarioEhAdmin(usuario);
  document.getElementById("perfil-funcao").hidden = !usuarioEhAdmin(usuario);
  atualizarAtividadesPerfil();
  if (perfilSeloAdmin) {
    perfilSeloAdmin.replaceChildren();
    if (usuarioEhAdmin(usuario)) {
      perfilSeloAdmin.appendChild(criarSeloVerificado());
    }
  }
}

// --- Notificações ---
function idNotificacao(...partes) {
  return partes
    .filter(Boolean)
    .map(parte => String(parte).replaceAll("/", "_"))
    .join("--");
}
async function criarNotificacao({
  destinatarioUid,
  tipo,
  postId = "",
  comentarioId = "",
  respostaId = "",
  eventoId = ""
}) {
  const usuario = auth.currentUser;
  if (
    !usuario?.uid ||
    !destinatarioUid ||
    destinatarioUid === usuario.uid || ivBlocked(destinatarioUid)
  ) {
    return;
  }
  const id = eventoId || idNotificacao(
    tipo,
    postId,
    comentarioId,
    respostaId,
    usuario.uid
  );
  await setDoc(
    doc(db, "notificacoes", destinatarioUid, "itens", id),
    {
      destinatarioUid,
      atorUid: usuario.uid,
      tipo,
      postId: String(postId || ""),
      comentarioId: String(comentarioId || ""),
      respostaId: String(respostaId || ""),
      lida: false,
      criadoEm: serverTimestamp()
    }
  );
}
async function removerNotificacao(destinatarioUid, notificacaoId) {
  if (!auth.currentUser?.uid || !destinatarioUid || !notificacaoId) return;
  try {
    await deleteDoc(
      doc(
        db,
        "notificacoes",
        destinatarioUid,
        "itens",
        notificacaoId
      )
    );
  } catch (erro) {
    if (erro?.code !== "permission-denied") {
      console.error("Erro ao remover notificação:", erro);
    }
  }
}
function textoDaNotificacao(notificacao) {
  const nomeAtor = obterNomePorUid(
    notificacao.atorUid,
    "Alguém"
  );
  if (notificacao.tipo === "aviso_admin") {
    const titulo = notificacao.titulo || "Aviso da equipe";
    const texto = notificacao.texto || "";
    return texto ? `${titulo}: ${texto}` : titulo;
  }
  const textos = {
    novo_seguidor: `${nomeAtor} começou a seguir você.`,
    solicitacao_aceita: `${nomeAtor} aceitou sua solicitação para seguir.`,
    mencao: `${nomeAtor} mencionou você ${notificacao.respostaId ? "em uma resposta" : notificacao.comentarioId ? "em um comentário" : "em uma publicação"}.`,
    curtida_post: `${nomeAtor} curtiu sua publicação.`,
    curtida_story: `${nomeAtor} curtiu seu story.`,
    mencao_story: `${nomeAtor} mencionou você em um story.`,
    comentario_post: `${nomeAtor} comentou na sua publicação.`,
    resposta_comentario: `${nomeAtor} respondeu seu comentário.`,
    curtida_comentario: `${nomeAtor} curtiu seu comentário.`,
    curtida_resposta: `${nomeAtor} curtiu sua resposta.`
  };
  return textos[notificacao.tipo] || `${nomeAtor} interagiu com você.`;
}
function abrirDestinoNotificacao(notificacao) {
  notificacoesPainel.hidden = true;
  notificacoesBotao.setAttribute("aria-expanded", "false");
  if (["curtida_story", "mencao_story"].includes(notificacao.tipo)) { window.ivOpenStoryNotification?.(notificacao); return; }
  if (["novo_seguidor","solicitacao_aceita"].includes(notificacao.tipo)) { window.showPage?.(publicProfileLink(notificacao.atorUid)); return; }
  if (notificacao.tipo === "mencao" && notificacao.postId) { window.showPage?.(`post-${notificacao.postId}`); abrirPostCompartilhado(); return; }
  if (notificacao.tipo === "aviso_admin" && !notificacao.postId) {
    return;
  }
  window.showPage?.("comunidade");
  window.setTimeout(() => {
    const card = document.getElementById(`post-${notificacao.postId}`);
    if (!card) return;
    soSalvos = false; temaFeed = ""; limparBuscaFeed(); followResetFeed(); atualizarFiltrosFeed();
    card.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
    card.classList.add("post-destaque-notificacao");
    window.setTimeout(
      () => card.classList.remove("post-destaque-notificacao"),
      1800
    );
  }, 120);
}
function renderizarNotificacoes() {
  if (!notificacoesLista) return;
  notificacoesLista.replaceChildren();
  const ordenadas = [...notificacoesAtuais, ...followNotifications]
    .filter(ivNotifyVisible)
    .sort((a, b) => {
      const ta = a.criadoEm?.toMillis?.() || 0;
      const tb = b.criadoEm?.toMillis?.() || 0;
      return tb - ta;
    })
    .slice(0, 40);
  const pendingCount=ivRequestsNotice();
  const naoLidas = ordenadas.filter(item => !item.lida).length+pendingCount;
  if (notificacoesBadge) {
    notificacoesBadge.hidden = naoLidas === 0;
    notificacoesBadge.textContent = naoLidas > 99 ? "99+" : String(naoLidas);
  }
  if (ordenadas.length === 0) {
    const vazio = document.createElement("p");
    vazio.className = "notificacoes-vazio";
    vazio.textContent = auth.currentUser && !ivNotify.ready ? (ivNotify.error ? "Não foi possível carregar suas preferências. Confira as configurações." : "Carregando notificações…") : pendingCount?"Nenhuma outra notificação para exibir.":"Nenhuma notificação para exibir.";
    notificacoesLista.appendChild(vazio);
    return;
  }
  ordenadas.forEach(notificacao => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "notificacao-item";
    item.classList.toggle("nao-lida", !notificacao.lida);
    const avatar = document.createElement("div");
    avatar.className = "notificacao-avatar";
    aplicarAvatar(
      avatar,
      notificacao.atorUid,
      obterNomePorUid(notificacao.atorUid, "U")
    );
    const conteudo = document.createElement("div");
    conteudo.className = "notificacao-conteudo";
    const texto = document.createElement("div");
    texto.className = "notificacao-texto";
    texto.textContent = textoDaNotificacao(notificacao);
    const data = document.createElement("span");
    data.className = "notificacao-data";
    data.textContent = formatarData(notificacao.criadoEm);
    conteudo.append(texto, data);
    if (!notificacao.lida) {
      const ponto = document.createElement("span");
      ponto.className = "notificacao-ponto";
      ponto.setAttribute("aria-label", "Não lida");
      item.append(avatar, conteudo, ponto);
    } else {
      item.append(avatar, conteudo);
    }
    item.addEventListener("click", async () => {
      if (!notificacao.lida && auth.currentUser) {
        try {
          await setDoc(
            doc(
              db,
              notificacao._follow ? "notificacoesSeguidores" : "notificacoes",
              auth.currentUser.uid,
              "itens",
              notificacao.id
            ),
            { lida: true },
            { merge: true }
          );
        } catch (erro) {
          console.error("Erro ao marcar notificação como lida:", erro);
        }
      }
      abrirDestinoNotificacao(notificacao);
    });
    notificacoesLista.appendChild(item);
  });
}
function iniciarNotificacoes(usuario) {
  if (unsubscribeNotificacoes) {
    unsubscribeNotificacoes();
    unsubscribeNotificacoes = null;
  }
  notificacoesAtuais = [];
  stopFollowNotifications?.(); stopFollowNotifications = null; followNotifications = [];
  ivNotifyStart(usuario);
  renderizarNotificacoes();
  if (!usuario?.uid) {
    if (notificacoesWrap) {
      notificacoesWrap.hidden = true;
      notificacoesWrap.style.display = "none";
    }
    if (notificacoesPainel) notificacoesPainel.hidden = true;
    if (notificacoesBadge) notificacoesBadge.hidden = true;
    renderizarNotificacoes();
    return;
  }
  if (notificacoesWrap) {
    notificacoesWrap.hidden = false;
    notificacoesWrap.style.display = "block";
  }
  stopFollowNotifications = onSnapshot(collection(db, "notificacoesSeguidores", usuario.uid, "itens"), snapshot => {
    if (auth.currentUser?.uid !== usuario.uid) return;
    followNotifications = snapshot.docs.map(item => ({...item.data(), id:item.id, _follow:true}));
    renderizarNotificacoes();
  }, erro => { console.warn("Notificações de seguidores indisponíveis:", erro.code); });
  unsubscribeNotificacoes = onSnapshot(
    collection(db, "notificacoes", usuario.uid, "itens"),
    snapshot => {
      if (auth.currentUser?.uid !== usuario.uid) return;
      notificacoesAtuais = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));
      renderizarNotificacoes();
    },
    erro => console.error("Erro ao carregar notificações:", erro)
  );
}
async function marcarTodasNotificacoesComoLidas() {
  const usuario = auth.currentUser;
  if (!usuario?.uid) return;
  const pendentes = [...notificacoesAtuais, ...followNotifications].filter(item => !item.lida && ivNotifyVisible(item));
  await Promise.all(
    pendentes.map(item =>
      setDoc(
        doc(
          db,
          item._follow ? "notificacoesSeguidores" : "notificacoes",
          usuario.uid,
          "itens",
          item.id
        ),
        { lida: true },
        { merge: true }
      )
    )
  );
}
function limparListenersCurtidasDoPost(postId) {
  const prefixo = `${postId}:`;
  [...unsubscribeCurtidasItens.entries()].forEach(([chave, unsubscribe]) => {
    if (!chave.startsWith(prefixo)) return;
    unsubscribe();
    unsubscribeCurtidasItens.delete(chave);
  });
}
function observarCurtidasItem(chave, colecaoCurtidas, botao, contador) {
  const anterior = unsubscribeCurtidasItens.get(chave);
  if (anterior) anterior();
  const unsubscribe = onSnapshot(
    colecaoCurtidas,
    snapshot => {
      const uid = auth.currentUser?.uid || "";
      const curtido = Boolean(uid && snapshot.docs.some(item => item.id === uid));
      botao.dataset.curtido = String(curtido);
      botao.classList.toggle("ativo", curtido);
      botao.setAttribute("aria-pressed", String(curtido));
      contador.textContent = String(snapshot.size);
      if (botao.closest(".comentario-principal")) {
        const bloco = botao.closest(".comentario-bloco");
        if (bloco) { bloco.dataset.curtidas = String(snapshot.size); if (bloco.parentElement?.dataset.ordem === "curtidos") ordenarComentariosVisiveis(bloco.parentElement); }
      }
    },
    erro => console.error("Erro ao carregar curtidas:", erro)
  );
  unsubscribeCurtidasItens.set(chave, unsubscribe);
}
// --- Interações e autenticação ---
function criarBotaoCurtirItem() {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "btn-curtir-comentario";
  botao.dataset.curtido = "false";
  botao.setAttribute("aria-pressed", "false");
  const icone = document.createElement("span");
  icone.className = "curtida-icone";
  icone.append(iconeFeed("heart"));
  const texto = document.createElement("span");
  texto.textContent = "Curtir";
  texto.className = "comentarios-curtir-label";
  const contador = document.createElement("span");
  contador.className = "curtida-contador";
  contador.textContent = "0";
  botao.append(icone, texto, contador);
  return { botao, contador };
}
async function alternarCurtidaItem({
  botao,
  refCurtida,
  donoUid,
  tipoNotificacao,
  postId,
  comentarioId = "",
  respostaId = "",
  notificacaoId
}) {
  if (botao.disabled || !usuarioPodeInteragir()) return;
  botao.disabled = true;
  const usuario = auth.currentUser;
  const curtido = botao.dataset.curtido === "true";
  try {
    if (curtido) {
      await deleteDoc(refCurtida);
      await removerNotificacao(donoUid, notificacaoId);
      return;
    }
    await setDoc(refCurtida, {
      uid: usuario.uid,
      criadoEm: serverTimestamp()
    });
    await criarNotificacao({
      destinatarioUid: donoUid,
      tipo: tipoNotificacao,
      postId,
      comentarioId,
      respostaId,
      eventoId: notificacaoId
    });
  } catch (erro) {
    console.error("Erro ao curtir:", erro);
    mostrarMensagem(
      `Não foi possível curtir (${erro.code || "erro"}).`,
      "erro",
      8000
    );
  } finally { botao.disabled = false; }
}
function mostrarMensagem(texto, tipo = "sucesso", tempo = 5000) {
  const dialog = document.querySelector(".dialog-comentarios[open]");
  if (dialog) {
    let aviso = dialog.querySelector(".comentarios-aviso");
    if (!aviso) { aviso = document.createElement("p"); aviso.className = "comentarios-aviso"; aviso.setAttribute("role", "status"); dialog.querySelector(".dialog-comentarios-topo").after(aviso); }
    aviso.textContent = texto;
    if (tempo) setTimeout(() => { if (aviso.textContent === texto) aviso.remove(); }, tempo);
  }
  mensagem.textContent = texto;
  mensagem.className = `mensagem-comunidade mensagem-${tipo}`;
  if (tempo) {
    window.setTimeout(() => {
      if (mensagem.textContent === texto) {
        mensagem.textContent = "";
        mensagem.className = "";
      }
    }, tempo);
  }
}
// --- Janela de acesso à comunidade ---
const authGuest = document.getElementById("auth-guest");
const authDialogClose = document.getElementById("auth-dialog-close");
const authDialogAviso = document.getElementById("auth-dialog-aviso");
let authResolvido = false;
let authEmEnvio = false;
let authAutoExibido = false;
const loginConteudo = document.getElementById("login-conteudo");
const recuperacaoPainel = document.getElementById("login-recuperacao");
const recuperacaoForm = document.getElementById("form-recuperacao");
const recuperacaoEmail = document.getElementById("recuperacao-email");
const recuperacaoErro = document.getElementById("recuperacao-erro");
const recuperacaoEnviar = document.getElementById("recuperacao-enviar");
const recuperacaoTitulo = document.getElementById("recuperacao-titulo");
const recuperacaoDescricao = document.getElementById("recuperacao-descricao");
const recuperacaoConfirmacao = document.getElementById("recuperacao-confirmacao");
function reiniciarRecuperacao() {
  loginConteudo.hidden = false;
  recuperacaoPainel.hidden = true;
  recuperacaoForm.hidden = false;
  recuperacaoDescricao.hidden = false;
  recuperacaoConfirmacao.hidden = true;
  recuperacaoTitulo.textContent = "Recuperar senha";
  recuperacaoErro.textContent = "";
  recuperacaoEmail.value = "";
}
function mostrarConfirmacaoRecuperacao() {
  recuperacaoTitulo.textContent = "Confira seu e-mail";
  recuperacaoDescricao.hidden = true;
  recuperacaoForm.hidden = true;
  recuperacaoConfirmacao.hidden = false;
  recuperacaoConfirmacao.focus({ preventScroll: true });
}


// Ajusta apenas a janela de acesso à área visível acima do teclado móvel.
const authMobile = window.matchMedia("(max-width: 860px)");
let authViewportRaf = 0;
function atualizarViewportAuth() {
  if (!areaAuth.open) return;
  if (!authMobile.matches) {
    areaAuth.removeAttribute("data-viewport-compact");
    for (const prop of ["--auth-visible-top", "--auth-visible-bottom", "--auth-visible-height"]) areaAuth.style.removeProperty(prop);
    return;
  }
  const viewport = window.visualViewport;
  const altura = viewport?.height || window.innerHeight;
  const topo = Math.max(0, viewport?.offsetTop || 0);
  const fundo = Math.max(0, window.innerHeight - topo - altura);
  areaAuth.style.setProperty("--auth-visible-top", `${topo}px`);
  areaAuth.style.setProperty("--auth-visible-bottom", `${fundo}px`);
  areaAuth.style.setProperty("--auth-visible-height", `${altura}px`);
  areaAuth.toggleAttribute("data-viewport-compact", altura < 480);

  // Mantém o campo ativo dentro da janela, sem rolar a página de fundo.
  const campo = document.activeElement;
  if (!areaAuth.contains(campo) || !campo.matches("input, textarea, select")) return;
  const janela = areaAuth.getBoundingClientRect();
  const cabecalho = areaAuth.querySelector(".auth-dialog-header");
  const limiteSuperior = Math.max(janela.top, cabecalho?.getBoundingClientRect().bottom || janela.top) + 8;
  const limiteInferior = Math.min(janela.bottom, topo + altura) - 8;
  const campoRect = campo.getBoundingClientRect();
  if (campoRect.bottom > limiteInferior) areaAuth.scrollTop += campoRect.bottom - limiteInferior;
  else if (campoRect.top < limiteSuperior) areaAuth.scrollTop -= limiteSuperior - campoRect.top;
}
function agendarViewportAuth() {
  if (!areaAuth.open || authViewportRaf) return;
  authViewportRaf = requestAnimationFrame(() => {
    authViewportRaf = 0;
    atualizarViewportAuth();
  });
}
window.visualViewport?.addEventListener("resize", agendarViewportAuth, { passive: true });
window.visualViewport?.addEventListener("scroll", agendarViewportAuth, { passive: true });
window.addEventListener("resize", agendarViewportAuth, { passive: true });
areaAuth.addEventListener("focusin", agendarViewportAuth);


// Cadastro guiado. A conta só é criada após a última etapa.
const formCadastro = document.getElementById("form-cadastro");
const cadastroEtapas = Array.from(formCadastro.querySelectorAll("[data-cadastro-etapa]"));
const cadastroTrilha = Array.from(document.querySelectorAll(".cadastro-trilha li"));
const cadastroVoltar = document.getElementById("cadastro-voltar");
const cadastroAvancar = document.getElementById("cadastro-avancar");
const cadastroNomePerfil = document.getElementById("cadastro-perfil-nome");
const cadastroEmail = document.getElementById("cadastro-email");
const cadastroSenha = document.getElementById("cadastro-senha");
const cadastroRotulos = ["Seu perfil", "Nome de usuário", "Dados de acesso"];
let cadastroEtapa = 1;

function mostrarEtapaCadastro(etapa, focar = true) {
  cadastroEtapa = Math.max(1, Math.min(cadastroEtapas.length, etapa));
  cadastroEtapas.forEach((painel, i) => { painel.hidden = i + 1 !== cadastroEtapa; });
  cadastroTrilha.forEach((item, i) => {
    item.classList.toggle("atual", i + 1 === cadastroEtapa);
    item.classList.toggle("concluida", i + 1 < cadastroEtapa);
    if (i + 1 === cadastroEtapa) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  document.getElementById("cadastro-etapa-contador").textContent = `Etapa ${cadastroEtapa} de ${cadastroEtapas.length}`;
  document.getElementById("cadastro-etapa-rotulo").textContent = cadastroRotulos[cadastroEtapa - 1];
  cadastroVoltar.hidden = cadastroEtapa === 1;
  cadastroAvancar.textContent = cadastroEtapa === cadastroEtapas.length ? "Criar conta" : "Continuar →";
  cadastroErro.textContent = "";
  if (focar && areaAuth.open && !painelCadastro.hidden) {
    cadastroEtapas[cadastroEtapa - 1].querySelector("input")?.focus({ preventScroll: true });
    areaAuth.scrollTop = 0;
    agendarViewportAuth();
  }
}
function erroEtapaCadastro(etapa, mensagem, campo) {
  mostrarEtapaCadastro(etapa, false);
  cadastroErro.textContent = mensagem;
  if (areaAuth.open && !painelCadastro.hidden) campo?.focus({ preventScroll: true });
}
cadastroVoltar.addEventListener("click", () => {
  if (!authEmEnvio) mostrarEtapaCadastro(cadastroEtapa - 1);
});
formCadastro.addEventListener("input", () => { cadastroErro.textContent = ""; });

function abrirJanelaAuth(modo = "cadastro", aviso = "") {
  if (auth.currentUser || authEmEnvio) return;
  authAutoExibido = true;
  mostrarPainelAuth(modo);
  authDialogAviso.textContent = aviso;
  authDialogAviso.hidden = !aviso;
  if (!areaAuth.open) {
    fecharComentariosAtivos();
    window.closeMobilePanels?.();
    areaAuth.showModal();
    document.body.classList.add("auth-dialog-aberto");
    areaAuth.scrollTop = 0;
    authDialogClose.focus({ preventScroll: true });
    agendarViewportAuth();
  }
}
function fecharJanelaAuth(forcar = false) {
  if (authEmEnvio && !forcar) return;
  if (areaAuth.open) areaAuth.close();
  document.body.classList.remove("auth-dialog-aberto");
}
function talvezAbrirJanelaAuth() {
  if (location.hash === "#admin" || !authResolvido || auth.currentUser || authEmEnvio || authAutoExibido) return;
  if (document.body.dataset.activePage === "comunidade" && location.hash !== "#buscar" && !location.hash.startsWith("#post-")) abrirJanelaAuth();
}
function definirEnvioAuth(ativo) {
  authEmEnvio = ativo;
  areaAuth.setAttribute("aria-busy", String(ativo));
  areaAuth.querySelectorAll("button").forEach(botao => { botao.disabled = ativo; });
  areaAuth.querySelectorAll("input").forEach(campo => { campo.readOnly = ativo; });
  if (!ativo && auth.currentUser) fecharJanelaAuth(true);
}
authDialogClose.addEventListener("click", () => fecharJanelaAuth());
areaAuth.addEventListener("cancel", event => { event.preventDefault(); fecharJanelaAuth(); });
areaAuth.addEventListener("close", () => {
  if (!areaAuth.open) {
    document.body.classList.remove("auth-dialog-aberto");
    // Não conserva senhas após fechar a janela.
    document.getElementById("login-senha").value = "";
    cadastroSenha.value = "";
    document.getElementById("cadastro-termos").checked = false;
    mostrarEtapaCadastro(1, false);
    reiniciarRecuperacao();
  }
});
let authCliqueFora = false;
areaAuth.addEventListener("pointerdown", event => { authCliqueFora = event.target === areaAuth; });
areaAuth.addEventListener("click", event => {
  if (authCliqueFora && event.target === areaAuth) fecharJanelaAuth();
  authCliqueFora = false;
});
document.getElementById("auth-open-cadastro").addEventListener("click", () => abrirJanelaAuth("cadastro"));
document.getElementById("auth-open-login").addEventListener("click", () => abrirJanelaAuth("login"));
document.addEventListener("site:pagechange", event => {
  if (event.detail.page === "comunidade") talvezAbrirJanelaAuth();
  else fecharJanelaAuth(true);
});
function mostrarPainelAuth(modo) {
  reiniciarRecuperacao();
  const cadastro = modo === "cadastro";
  if (cadastroErro) cadastroErro.textContent = "";
  if (loginErro) loginErro.textContent = "";
  painelCadastro.hidden = !cadastro;
  painelLogin.hidden = cadastro;
  tabCadastro.classList.toggle("ativo", cadastro);
  tabLogin.classList.toggle("ativo", !cadastro);
  tabCadastro.setAttribute("aria-selected", String(cadastro));
  tabLogin.setAttribute("aria-selected", String(!cadastro));
  if (areaAuth.open) { areaAuth.scrollTop = 0; agendarViewportAuth(); }
}
tabCadastro.addEventListener("click", () => mostrarPainelAuth("cadastro"));
tabLogin.addEventListener("click", () => mostrarPainelAuth("login"));
document.getElementById("ir-login").addEventListener("click", () => mostrarPainelAuth("login"));
document.getElementById("ir-cadastro").addEventListener("click", () => mostrarPainelAuth("cadastro"));

document.getElementById("login-recuperar").addEventListener("click", () => {
  if (authEmEnvio) return;
  reiniciarRecuperacao();
  recuperacaoEmail.value = document.getElementById("login-email").value.trim();
  document.getElementById("login-senha").value = "";
  loginErro.textContent = "";
  loginConteudo.hidden = true;
  recuperacaoPainel.hidden = false;
  areaAuth.scrollTop = 0;
  recuperacaoEmail.focus({ preventScroll: true });
  agendarViewportAuth();
});
document.getElementById("recuperacao-voltar").addEventListener("click", () => {
  if (authEmEnvio) return;
  const email = recuperacaoEmail.value.trim();
  mostrarPainelAuth("login");
  document.getElementById("login-email").value = email;
  document.getElementById("login-email").focus({ preventScroll: true });
});
recuperacaoEmail.addEventListener("input", () => { recuperacaoErro.textContent = ""; });
recuperacaoForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (authEmEnvio || recuperacaoPainel.hidden || !recuperacaoForm.reportValidity()) return;
  const email = recuperacaoEmail.value.trim();
  recuperacaoErro.textContent = "";
  definirEnvioAuth(true);
  recuperacaoEnviar.textContent = "Enviando…";
  try {
    await sendPasswordResetEmail(auth, email);
    if (areaAuth.open && !recuperacaoPainel.hidden) mostrarConfirmacaoRecuperacao();
  } catch (erro) {
    if (!areaAuth.open || recuperacaoPainel.hidden) return;
    if (erro.code === "auth/user-not-found") {
      mostrarConfirmacaoRecuperacao();
    } else {
      const mensagens = {
        "auth/invalid-email": "Informe um e-mail válido.",
        "auth/too-many-requests": "Muitas tentativas. Tente novamente mais tarde.",
        "auth/network-request-failed": "Verifique sua conexão e tente novamente."
      };
      recuperacaoErro.textContent = mensagens[erro.code] || "Não foi possível solicitar a recuperação. Tente novamente mais tarde.";
    }
  } finally {
    recuperacaoEnviar.textContent = "Enviar link de recuperação";
    definirEnvioAuth(false);
  }
});

formCadastro.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (authEmEnvio) return;
  if (cadastroErro) cadastroErro.textContent = "";
  const nomePerfil = cadastroNomePerfil.value.trim();
  const username = cadastroUsuarioInput.value.trim();
  const usernameKey = normalizarUsername(username);
  const email = cadastroEmail.value.trim();
  const senha = cadastroSenha.value;
  if (!nomePerfil || nomePerfil.length > 40) {
    erroEtapaCadastro(1, "Digite um nome de perfil com até 40 caracteres.", cadastroNomePerfil);
    return;
  }
  if (cadastroEtapa === 1) {
    mostrarEtapaCadastro(2);
    return;
  }
  if (!usernameValido(username)) {
    erroEtapaCadastro(2, "Use de 3 a 24 caracteres, somente letras minúsculas, números, ponto, _ ou -.", cadastroUsuarioInput);
    return;
  }
  if (usernameReservadoParaAdmin(usernameKey)) {
    erroEtapaCadastro(2, "Esse nome de usuário está reservado.", cadastroUsuarioInput);
    return;
  }
  if (cadastroEtapa === 2) {
    definirEnvioAuth(true);
    cadastroAvancar.textContent = "Verificando…";
    try {
      const existente = await getDoc(doc(db, "usernames", usernameKey));
      if (existente.exists()) {
        erroEtapaCadastro(2, "Esse nome de usuário já está em uso.", cadastroUsuarioInput);
        return;
      }
      mostrarEtapaCadastro(3);
    } catch (erro) {
      console.error("Erro ao verificar nome de usuário:", erro);
      erroEtapaCadastro(2, "Não foi possível verificar o nome de usuário. Tente novamente.", cadastroUsuarioInput);
    } finally {
      definirEnvioAuth(false);
      cadastroAvancar.textContent = cadastroEtapa === 3 ? "Criar conta" : "Continuar →";
    }
    return;
  }
  if (!email || !cadastroEmail.validity.valid) {
    erroEtapaCadastro(3, "Digite um e-mail válido.", cadastroEmail);
    return;
  }
  if (ADMIN_EMAILS.has(email.toLowerCase())) {
    erroEtapaCadastro(3, "Este endereço é reservado.", cadastroEmail);
    return;
  }
  if (senha.length < 6) {
    erroEtapaCadastro(3, "Crie uma senha com pelo menos 6 caracteres.", cadastroSenha);
    return;
  }
  const aceiteTermos = document.getElementById("cadastro-termos");
  if (!aceiteTermos.checked) {
    erroEtapaCadastro(3, "Leia e aceite os termos e diretrizes e confirme a ciência da política de privacidade.", aceiteTermos);
    return;
  }
  definirEnvioAuth(true);
  try {
    const usernameExistente = await getDoc(doc(db, "usernames", usernameKey));
    if (usernameExistente.exists()) {
      erroEtapaCadastro(2, "Esse nome de usuário já está em uso.", cadastroUsuarioInput);
      return;
    }
    const credencial = await createUserWithEmailAndPassword(auth, email, senha);
    try {
      await salvarPerfilNoFirestore(credencial.user, nomePerfil, username, "");
    } catch (erroPerfil) {
      try { await deleteUser(credencial.user); } catch (erroExcluirConta) { console.error("Erro ao desfazer cadastro:", erroExcluirConta); }
      throw erroPerfil;
    }
    await carregarPerfilAtual(credencial.user);
    atualizarInterfaceUsuario(credencial.user);
    event.target.reset();
    mostrarEtapaCadastro(1, false);
    cadastroErro.textContent = "";
    mostrarMensagem("Conta criada com sucesso! 🌱");
  } catch (erro) {
    console.error("Erro no cadastro:", erro);
    if (erro?.codigoPerfil === "username-em-uso") return erroEtapaCadastro(2, "Esse nome de usuário já está em uso.", cadastroUsuarioInput);
    if (erro?.codigoPerfil === "username-reservado") return erroEtapaCadastro(2, "Esse nome de usuário está reservado.", cadastroUsuarioInput);
    const mensagens = {
      "auth/email-already-in-use": "Este e-mail já possui uma conta. Faça login.",
      "auth/invalid-email": "Digite um e-mail válido.",
      "auth/weak-password": "Escolha uma senha mais forte.",
      "auth/operation-not-allowed": "O login por e-mail e senha não está ativado no Firebase.",
      "auth/too-many-requests": "Muitas tentativas. Tente novamente depois.",
      "auth/network-request-failed": "Falha de conexão. Verifique sua internet."
    };
    cadastroErro.textContent = mensagens[erro.code] || erro?.message || "Não foi possível criar a conta.";
  } finally {
    definirEnvioAuth(false);
  }
});

document.getElementById("form-login").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (authEmEnvio) return;
  if (loginErro) loginErro.textContent = "";
  const email = document.getElementById("login-email").value.trim();
  const senha = document.getElementById("login-senha").value;
  definirEnvioAuth(true);
  try {
    const credencial = await signInWithEmailAndPassword(auth, email, senha);
    atualizarInterfaceUsuario(credencial.user);
    event.target.reset();
    if (loginErro) loginErro.textContent = "";
    mostrarMensagem("Login realizado com sucesso!");
  } catch (erro) {
    console.error("Erro no login:", erro);
    if (loginErro) {
      loginErro.textContent = "Usuário ou senha incorretos.";
    }
  } finally {
    definirEnvioAuth(false);
  }
});

function posicionarPainelNotificacoesMobile() {
  if (!notificacoesPainel) return;
  if (window.innerWidth > 860) {
    notificacoesPainel.style.removeProperty("--notifications-top");
    notificacoesPainel.style.removeProperty("--notifications-height");
    return;
  }
  const navShell = document.querySelector(".nav-shell");
  if (!navShell) return;
  const viewport = window.visualViewport;
  const viewportTop = viewport?.offsetTop || 0;
  const viewportBottom = viewportTop + (viewport?.height || window.innerHeight);
  const top = Math.min(viewportBottom, Math.max(viewportTop, Math.round(navShell.getBoundingClientRect().bottom)));
  notificacoesPainel.style.setProperty("--notifications-top", `${top}px`);
  notificacoesPainel.style.setProperty("--notifications-height", `${Math.max(0, Math.floor(viewportBottom - top - 8))}px`);
}
notificacoesBotao?.addEventListener("click", event => {
  event.stopPropagation();
  const abrir = notificacoesPainel.hidden;
  if (abrir) {
    posicionarPainelNotificacoesMobile();
  }
  notificacoesPainel.hidden = !abrir;
  notificacoesBotao.setAttribute("aria-expanded", String(abrir));
});
notificacoesPainel?.addEventListener("click", event => {
  event.stopPropagation();
});
let posicionamentoNotificacoesRaf = 0;
function atualizarPosicaoNotificacoesAbertas() {
  if (!notificacoesPainel || notificacoesPainel.hidden || posicionamentoNotificacoesRaf) return;
  posicionamentoNotificacoesRaf = requestAnimationFrame(() => {
    posicionamentoNotificacoesRaf = 0;
    if (!notificacoesPainel.hidden) posicionarPainelNotificacoesMobile();
  });
}
window.addEventListener(
  "scroll",
  atualizarPosicaoNotificacoesAbertas,
  { passive: true }
);
window.addEventListener(
  "resize",
  atualizarPosicaoNotificacoesAbertas,
  { passive: true }
);
window.visualViewport?.addEventListener(
  "resize",
  atualizarPosicaoNotificacoesAbertas,
  { passive: true }
);
window.visualViewport?.addEventListener(
  "scroll",
  atualizarPosicaoNotificacoesAbertas,
  { passive: true }
);
notificacoesMarcarLidas?.addEventListener("click", async event => {
  event.stopPropagation();
  try {
    await marcarTodasNotificacoesComoLidas();
  } catch (erro) {
    console.error("Erro ao marcar notificações:", erro);
  }
});
document.addEventListener("click", event => {
  if (
    !notificacoesPainel ||
    notificacoesPainel.hidden ||
    notificacoesWrap?.contains(event.target)
  ) {
    return;
  }
  notificacoesPainel.hidden = true;
  notificacoesBotao?.setAttribute("aria-expanded", "false");
});

document.getElementById("btn-sair").addEventListener("click", async () => {
  await signOut(auth);
  mostrarMensagem("Você saiu da sua conta.");
});
onAuthStateChanged(auth, async usuario => {
  authResolvido=false;
  ivAdminAuthorizedUid='';
  document.getElementById('admin-tools').hidden=true;
  await ivConfirmAdmin(usuario);
  if ((auth.currentUser?.uid || null) !== (usuario?.uid || null)) return;
  atualizarPainelAdmin(usuario);
  ivRequestsStart(null);
  ivPrivacyRefresh();
  if(!usuarioEhAdmin(usuario)||ivAdminSession!==(usuario?.uid||'')){ivAdminSession=usuario?.uid||'';ivAdminPosts=[];adminDadosCache.publicacoes=[];adminDadosCache.denuncias=[];adminDadosCache.usuarios=[];adminDenunciasCarregadas=false;}
  if(ivNotify.uid !== (usuario?.uid||'')) {
    ivNotifyStart(null); notificacoesAtuais=[]; followNotifications=[]; renderizarNotificacoes();
  }
  await carregarPerfilAtual(usuario);
  if ((auth.currentUser?.uid || null) !== (usuario?.uid || null)) return;
  authResolvido = true;
  ivBlockStart(usuario);
  atualizarInterfaceUsuario(usuario);
  publicProfileRender();
  followStartOwn(usuario);
  ivRequestsStart(usuario);
  ivPrivacyRefresh();
  atualizarPainelAdmin(usuario);
  iniciarNotificacoes(usuario);
  window.setTimeout(() => {
    comentariosAbertos.forEach((elemento, postId) => {
      if (elemento?.isConnected) carregarComentarios(postId, elemento);
      else comentariosAbertos.delete(postId);
    });
  }, 0);
});
function atualizarInterfaceUsuario(usuario) {
  authGuest.hidden = Boolean(usuario);
  if (!usuario) {
    usuarioLogado.hidden = true;
    publicacaoLauncher.hidden = false;
    if (!criarPublicacao.hidden) fecharCriacaoPublicacao({ restaurarFoco: false });
    talvezAbrirJanelaAuth();
  } else {
    if (!authEmEnvio) fecharJanelaAuth(true);
    usuarioLogado.hidden = false;
    publicacaoLauncher.hidden = false;
    if (!criarPublicacao.hidden && composerOwner !== usuario.uid) fecharCriacaoPublicacao({ restaurarFoco: false });
    nomeUsuario.replaceChildren();
    const identidadeLogada = document.createElement("span");
    identidadeLogada.className = "usuario-logado-identidade";
    const linhaNome = document.createElement("span");
    linhaNome.className = "usuario-logado-nome-linha";
    const nomeLogado = document.createElement("span");
    nomeLogado.className = "usuario-logado-nome";
    nomeLogado.textContent = obterNomePorUid(
      usuario.uid,
      usuario.displayName || usuario.email || "Usuário"
    );
    linhaNome.appendChild(nomeLogado);
    if (usuarioEhAdmin(usuario)) {
      linhaNome.appendChild(criarSeloVerificado());
    }
    const usernameLogado = document.createElement("span");
    usernameLogado.className = "usuario-logado-username";
    const handle = obterUsernamePorUid(usuario.uid, perfilAtual?.username || "");
    usernameLogado.textContent = handle ? `@${handle}` : "";
    identidadeLogada.append(linhaNome, usernameLogado);
    nomeUsuario.appendChild(identidadeLogada);
  }
  atualizarInterfacePerfil(usuario);
  if (!criarPublicacao.hidden && usuario) atualizarAutorComposer();
  agendarRenderPosts();
}

onSnapshot(collection(db, "usuarios"), snapshot => {
  publicProfileUsersReady = true; publicProfileUsersError = false;
  let perfilMudou = false;
  for (const mudanca of snapshot.docChanges()) {
    const item = mudanca.doc;
    if (mudanca.type === "removed") perfisUsuarios.delete(item.id);
    else perfisUsuarios.set(item.id, { uid: item.id, ...item.data() });
    if (item.id === auth.currentUser?.uid) perfilMudou = true;
  }
  if (perfilMudou) {
    perfilAtual = perfisUsuarios.get(auth.currentUser.uid) || null;
    atualizarInterfacePerfil(auth.currentUser);
    if (!criarPublicacao.hidden) atualizarAutorComposer();
  }
  ivPrivacyRefresh();
  renderizarNotificacoes();
  agendarRenderPosts();
  ivCommentSyncDialog(dialogComentarios);
  comentariosAbertos.forEach((elemento, postId) => {
    if (elemento?.isConnected) carregarComentarios(postId, elemento);
  });
  publicProfileRender();
  followRenderDialog();
  ivSearchRender();
  ivBlockRender();ivRequestsRender();
}, erro => { publicProfileUsersReady = true; publicProfileUsersError = true; ivPrivacyRefresh(); publicProfileRender(); ivSearchRender(); console.error("Erro ao carregar perfis:", erro); });

onSnapshot(collection(db, "adminRoles"), {includeMetadataChanges:true}, snapshot => {
  adminUidsPublicos.clear();
  if(!snapshot.metadata.fromCache) snapshot.forEach(item => { if(item.data().enabled === true) adminUidsPublicos.add(item.id); });
  if(!snapshot.metadata.fromCache && ivAdminAuthorizedUid && !adminUidsPublicos.has(ivAdminAuthorizedUid)) {
    ivAdminAuthorizedUid='';ivAdminPosts=[];adminDadosCache.publicacoes=[];adminDadosCache.denuncias=[];adminDadosCache.usuarios=[];adminDenunciasCarregadas=false;
    atualizarPainelAdmin(auth.currentUser);atualizarInterfaceUsuario(auth.currentUser);
  }
  publicProfileRender();
  agendarRenderPosts();
  comentariosAbertos.forEach((elemento, postId) => {
    if (elemento?.isConnected) carregarComentarios(postId, elemento);
  });
}, erro => {
  adminUidsPublicos.clear();
  if(ivAdminAuthorizedUid){ivAdminAuthorizedUid='';atualizarPainelAdmin(auth.currentUser);atualizarInterfaceUsuario(auth.currentUser);}
  console.error("Erro ao carregar administradores verificados:", erro);
});
// Restrições da conta: dados privados, sincronizados com o servidor.
let ivModState={uid:'',ready:false,data:null},ivModStop=null,ivModTimer=null;
function ivModLabel(data,now=Date.now()){
 if(!data||data.status==='active')return 'Sem restrições';
 if(data.status==='warning')return 'Advertência';
 if(data.status==='banned')return 'Banimento de interações';
 if(data.status==='suspended')return (data.until?.toMillis?.()||0)>now?'Suspensão temporária':'Suspensão encerrada';
 return 'Estado indisponível';
}
function ivModRestricted(data,now=Date.now()){return data?.status==='banned'||(data?.status==='suspended'&&(data.until?.toMillis?.()||0)>now);}
function ivModRender(){
 const data=ivModState.uid===auth.currentUser?.uid&&ivModState.ready?ivModState.data:null;
 const restricted=ivModRestricted(data), warning=data?.status==='warning';
 const title=ivModLabel(data);const until=data?.status==='suspended'&&restricted?` Até ${data.until.toDate().toLocaleString('pt-BR')}.`:'';
 for(const node of document.querySelectorAll('[data-iv-moderation-notice]')){
  node.hidden=!(restricted||warning);node.querySelector('strong').textContent=restricted||warning?title:'';
  node.querySelector('p').textContent=restricted||warning?`${data.reason || ''}.${until}${restricted?' Você ainda pode acessar seus dados e configurações.':''}`:'';
 }
}
function ivModStart(user){
 ivModStop?.();clearInterval(ivModTimer);ivModState={uid:user?.uid||'',ready:false,data:null};ivModRender();
 if(!user)return;const uid=user.uid;
 ivModStop=onSnapshot(doc(db,'accountModeration',uid),{includeMetadataChanges:true},snap=>{
  if(ivModState.uid!==uid||auth.currentUser?.uid!==uid||snap.metadata.fromCache)return;
  ivModState.ready=true;ivModState.data=snap.exists()?snap.data():null;ivModRender();
 },()=>{if(ivModState.uid===uid){ivModState.ready=false;ivModState.data=null;ivModRender();}});
 ivModTimer=setInterval(ivModRender,30000);
}
function ivModCanInteract(){
 if(!auth.currentUser)return true;
 if(ivModState.uid!==auth.currentUser.uid||!ivModState.ready){mostrarMensagem('Não foi possível confirmar a situação da conta. Confira a conexão e tente novamente.','erro');return false;}
 if(ivModRestricted(ivModState.data)){mostrarMensagem('Sua conta está com interações restritas. Consulte o aviso nas configurações.','erro',8000);return false;}
 return true;
}
function usuarioPodeInteragir() {
  if (ivAccountDeletion.isBusy()) return false;
  const usuario = auth.currentUser;
  if (!usuario) {
    fecharComentariosAtivos();
    abrirJanelaAuth("login", "Faça login para participar da comunidade.");
    return false;
  }
  if (!ivModCanInteract()) return false;
  if (!perfilAtual?.usernameKey) {
    fecharComentariosAtivos();
    window.showPage?.("perfil");
    abrirEditorPerfil();
    mensagemPerfil("Escolha um nome de usuário para continuar.", "erro");
    return false;
  }
  return true;
}
// --- Editor de publicações ---
function atualizarAutorComposer() {
  const uid = auth.currentUser?.uid;
  composerName.textContent = obterNomePerfilAtual();
  aplicarAvatar(composerAvatar, uid, composerName.textContent);
}
function mostrarErroComposer(texto = "") {
  composerError.textContent = texto;
  composerError.hidden = !texto;
}
function renderizarFotosComposer() {
  postImagemLista.replaceChildren();
  postImagemPreview.hidden = !composerFotos.length;
  postImagemContador.textContent = `${composerFotos.length} / 5 fotos · Use as setas para organizar`;
  composerAddImage.querySelector("span").textContent = composerFotos.length ? `Adicionar fotos (${composerFotos.length}/5)` : "Adicionar fotos";
  composerAddImage.disabled = btnPublicar.disabled || composerFotos.length >= 5;
  composerFotos.forEach((foto, i) => {
    const tile = document.createElement("div"); tile.className = "composer-gallery-tile";
    const img = document.createElement("img"); img.src = foto.url; img.alt = `Foto ${i+1}`;
    const numero = document.createElement("span"); numero.className = "composer-gallery-number"; numero.textContent = i+1;
    const controls = document.createElement("div"); controls.className = "composer-gallery-controls";
    for (const [acao, texto, rotulo, indisponivel] of [["prev","‹","Mover foto para antes",i===0],["next","›","Mover foto para depois",i===composerFotos.length-1],["remove","×","Remover foto",false]]) {
      const btn = document.createElement("button"); btn.type = "button"; btn.textContent = texto; btn.title = rotulo; btn.setAttribute("aria-label",`${rotulo} (${i+1})`); btn.disabled = indisponivel || btnPublicar.disabled;
      btn.addEventListener("click", () => {
        if (btnPublicar.disabled) return;
        if (acao === "remove") { URL.revokeObjectURL(composerFotos.splice(i,1)[0].url); }
        else { const j = i+(acao==="prev"?-1:1); [composerFotos[i],composerFotos[j]]=[composerFotos[j],composerFotos[i]]; }
        mostrarErroComposer(); renderizarFotosComposer();
      }); controls.append(btn);
    }
    tile.append(img,numero,controls); postImagemLista.append(tile);
  });
}
function limparImagemComposer() {
  composerFotos.forEach(foto => URL.revokeObjectURL(foto.url));
  composerFotos = []; postImagemInput.value = ""; renderizarFotosComposer();
}
function atualizarEstadoComposer(aberto) {
  document.body.classList.toggle("composer-open", aberto);
  btnPublicacaoPlus.setAttribute("aria-expanded", String(aberto));
  mobileCreate.classList.toggle("active-tab", aberto);
  mobileCreate.setAttribute("aria-expanded", String(aberto));
  const abaComunidade = document.querySelector('#mobile-bottom-nav [data-page="comunidade"]');
  abaComunidade.classList.toggle("active-tab", !aberto && document.body.dataset.activePage === "comunidade");
  if (aberto) {
    abaComunidade.removeAttribute("aria-current");
    mobileCreate.setAttribute("aria-current", "page");
    composerBackground = [...document.querySelectorAll('body > .hero, body > .nav-shell, body > main, body > footer')].map(el => [el, el.inert]);
    composerBackground.forEach(([el]) => { el.inert = true; });
    atualizarViewportComposer();
  } else {
    mobileCreate.removeAttribute("aria-current");
    if (document.body.dataset.activePage === "comunidade") abaComunidade.setAttribute("aria-current", "page");
    composerBackground.forEach(([el, anterior]) => { el.inert = anterior; });
    composerBackground = [];
  }
}
function atualizarViewportComposer() {
  if (criarPublicacao.hidden) return;
  const viewport = window.visualViewport;
  const mobile = composerMobile.matches;
  composer.setAttribute("aria-modal", String(!mobile));
  criarPublicacao.style.setProperty("--composer-viewport-height", `${viewport?.height || window.innerHeight}px`);
  criarPublicacao.style.setProperty("--composer-viewport-top", `${viewport?.offsetTop || 0}px`);
  const teclado = mobile && viewport?.scale === 1 && window.innerHeight - viewport.height > 140;
  document.body.classList.toggle("composer-keyboard", Boolean(teclado));
}
function abrirCriacaoPublicacao({ substituirHistorico = false } = {}) {
  if (!criarPublicacao.hidden) return true;
  if (!usuarioPodeInteragir()) return false;
  composerOwner = auth.currentUser.uid;
  composerFocus = document.activeElement;
  window.closeMobilePanels?.();
  atualizarAutorComposer();
  mostrarErroComposer();
  criarPublicacao.hidden = false;
  atualizarEstadoComposer(true);
  if (location.hash !== "#criar") {
    if (substituirHistorico) history.replaceState({ composer: true }, "", "#criar");
    else history.pushState({ composer: true }, "", "#criar");
  }
  // Não abre o teclado automaticamente no celular.
  (composerMobile.matches ? composer : postTitulo).focus({ preventScroll: true });
  return true;
}
function fecharCriacaoPublicacao({ navegar = true, restaurarFoco = true } = {}) {
  if (criarPublicacao.hidden) return;
  criarPublicacao.hidden = true;
  formPublicacao.reset();
  contadorTexto.textContent = "0 / 1500";
  limparImagemComposer();
  mostrarErroComposer();
  atualizarEstadoComposer(false);
  document.body.classList.remove("composer-keyboard");
  composerOwner = null;
  if (navegar && location.hash === "#criar") {
    if (history.state?.composer) history.back();
    else history.replaceState(null, "", "#comunidade");
  }
  if (restaurarFoco) {
    const alvo = composerFocus?.isConnected && composerFocus !== document.body && composerFocus.getClientRects().length
      ? composerFocus : (composerMobile.matches ? mobileCreate : btnPublicacaoPlus);
    alvo.focus({ preventScroll: true });
  }
  composerFocus = null;
}
function solicitarFechamentoPublicacao(navegar = true) {
  if (criarPublicacao.hidden) return true;
  if (btnPublicar.disabled) return false;
  const rascunho = postTitulo.value.trim() || postTexto.value.trim() || composerFotos.length;
  if (rascunho && !window.confirm("Descartar esta publicação? O texto e as fotos serão perdidos.")) return false;
  fecharCriacaoPublicacao({ navegar, restaurarFoco: navegar });
  return true;
}
window.abrirCriacaoPublicacao = abrirCriacaoPublicacao;
window.solicitarFechamentoPublicacao = solicitarFechamentoPublicacao;
btnPublicacaoPlus.addEventListener("click", () => window.ivOpenCreateMenu?.());
btnCancelarPublicacao.addEventListener("click", () => solicitarFechamentoPublicacao());
criarPublicacao.addEventListener("click", event => {
  if (event.target === criarPublicacao) solicitarFechamentoPublicacao();
});
composerAddImage.addEventListener("click", () => postImagemInput.click());
window.addEventListener("resize", atualizarViewportComposer, { passive: true });
window.visualViewport?.addEventListener("resize", atualizarViewportComposer, { passive: true });
window.visualViewport?.addEventListener("scroll", atualizarViewportComposer, { passive: true });
document.addEventListener("keydown", event => {
  if (criarPublicacao.hidden) return;
  if (event.key === "Escape") { event.preventDefault(); solicitarFechamentoPublicacao(); return; }
  if (event.key !== "Tab") return;
  const seletor = 'button:not([disabled]), input:not([hidden]):not([disabled]), textarea:not([disabled]), a[href]';
  const elementos = [...composer.querySelectorAll(seletor), ...(composerMobile.matches ? document.querySelectorAll('#mobile-bottom-nav a, #mobile-bottom-nav button') : [])].filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
  const primeiro = elementos[0], ultimo = elementos.at(-1);
  if (event.shiftKey && (document.activeElement === primeiro || document.activeElement === composer)) { event.preventDefault(); ultimo?.focus(); }
  else if (!event.shiftKey && document.activeElement === ultimo) { event.preventDefault(); primeiro?.focus(); }
});
window.addEventListener("beforeunload", event => {
  if (!criarPublicacao.hidden && (postTitulo.value.trim() || postTexto.value.trim() || composerFotos.length)) {
    event.preventDefault(); event.returnValue = "";
  }
});

// --- Processamento de imagens ---
const LIMITE_IMAGEM_DATA_URL = 280000;
const LIMITE_ARQUIVO_ORIGINAL = 12 * 1024 * 1024;
function lerArquivoComoDataURL(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    leitor.readAsDataURL(arquivo);
  });
}
function carregarImagem(dataUrl) {
  return new Promise((resolve, reject) => {
    const imagem = new Image();
    imagem.onload = () => resolve(imagem);
    imagem.onerror = () => reject(new Error("Formato de imagem inválido."));
    imagem.src = dataUrl;
  });
}
async function comprimirImagem(arquivo, limite = LIMITE_IMAGEM_DATA_URL) {
  if (!arquivo) return "";
  if (!arquivo.type?.startsWith("image/")) {
    throw new Error("Escolha um arquivo de imagem.");
  }
  if (arquivo.size > LIMITE_ARQUIVO_ORIGINAL) {
    throw new Error("A imagem original deve ter no máximo 12 MB.");
  }
  const original = await lerArquivoComoDataURL(arquivo);
  const imagem = await carregarImagem(original);
  let largura = imagem.naturalWidth || imagem.width;
  let altura = imagem.naturalHeight || imagem.height;
  const maxLado = 1280;
  const escalaInicial = Math.min(1, maxLado / Math.max(largura, altura));
  largura = Math.max(1, Math.round(largura * escalaInicial));
  altura = Math.max(1, Math.round(altura * escalaInicial));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Seu navegador não conseguiu preparar a imagem.");
  let resultado = "";
  let qualidade = 0.78;
  for (let tentativa = 0; tentativa < 24; tentativa++) {
    canvas.width = largura;
    canvas.height = altura;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, largura, altura);
    ctx.drawImage(imagem, 0, 0, largura, altura);
    resultado = canvas.toDataURL("image/jpeg", qualidade);
    if (resultado.length <= limite) return resultado;
    if (qualidade > 0.48) {
      qualidade -= 0.08;
    } else {
      largura = Math.max(1, Math.round(largura * 0.82));
      altura = Math.max(1, Math.round(altura * 0.82));
      qualidade = 0.62;
    }
  }
  if (resultado.length > limite) {
    throw new Error("A imagem ficou grande demais mesmo após a compressão. Escolha outra imagem.");
  }
  return resultado;
}
async function comprimirFotoPerfil(arquivo) {
  if (!arquivo) return "";
  if (!arquivo.type?.startsWith("image/")) throw new Error("Escolha uma imagem.");
  if (arquivo.size > LIMITE_ARQUIVO_ORIGINAL) throw new Error("A imagem deve ter no máximo 12 MB.");
  const original = await lerArquivoComoDataURL(arquivo);
  const imagem = await carregarImagem(original);
  const iw = imagem.naturalWidth || imagem.width;
  const ih = imagem.naturalHeight || imagem.height;
  const lado = Math.min(iw, ih);
  const ox = Math.max(0, (iw - lado) / 2);
  const oy = Math.max(0, (ih - lado) / 2);
  const canvas = document.createElement("canvas");
  canvas.width = 240; canvas.height = 240;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Não foi possível preparar a foto.");
  ctx.fillStyle = "#fff"; ctx.fillRect(0,0,240,240);
  ctx.drawImage(imagem, ox, oy, lado, lado, 0, 0, 240, 240);
  let qualidade = .82;
  let resultado = canvas.toDataURL("image/jpeg", qualidade);
  while (resultado.length > 80000 && qualidade > .42) {
    qualidade -= .08;
    resultado = canvas.toDataURL("image/jpeg", qualidade);
  }
  if (resultado.length > 80000) throw new Error("Escolha uma foto menor.");
  return resultado;
}
function configurarPreviewImagem(input, caixa, imagem, remover) {
  if (!input || !caixa || !imagem || !remover) return;
  input.addEventListener("change", async () => {
    const arquivo = input.files?.[0];
    if (!arquivo) {
      caixa.hidden = true;
      imagem.removeAttribute("src");
      return;
    }
    try {
      const dataUrl = await lerArquivoComoDataURL(arquivo);
      imagem.src = dataUrl;
      caixa.hidden = false;
    } catch {
      input.value = "";
      caixa.hidden = true;
    }
  });
  remover.addEventListener("click", () => {
    input.value = "";
    imagem.removeAttribute("src");
    caixa.hidden = true;
  });
}
// Selecione várias fotos, inclusive em seleções sucessivas.
postImagemInput.addEventListener("change", () => {
  const arquivos = [...(postImagemInput.files || [])]; postImagemInput.value = "";
  if (criarPublicacao.hidden || btnPublicar.disabled || !arquivos.length) return;
  mostrarErroComposer();
  if (composerFotos.length + arquivos.length > 5) { mostrarErroComposer("Você pode adicionar até 5 fotos por publicação."); return; }
  if (arquivos.some(a => !["image/jpeg","image/png","image/webp"].includes(a.type) || a.size > LIMITE_ARQUIVO_ORIGINAL || !a.size)) { mostrarErroComposer("Escolha fotos JPG, PNG ou WebP de até 12 MB cada."); return; }
  composerFotos.push(...arquivos.map(arquivo => ({arquivo,url:URL.createObjectURL(arquivo)})));
  renderizarFotosComposer();
});
perfilIrLogin?.addEventListener("click", () => {
  window.showPage?.("comunidade");
  abrirJanelaAuth("login");
});
// --- Edição de perfil: rascunho separado dos dados persistidos ---
function atualizarFotoEditor() {
  const foto = fotoPerfilPendente === undefined ? (perfilEdicaoBase?.foto || "") : fotoPerfilPendente;
  definirImagemOuInicial(perfilFotoPreviewImg, document.getElementById("perfil-editor-inicial"), foto, perfilNomeInput.value || "U");
  perfilRemoverFoto.hidden = !foto;
  ivField("iv-editor-name").textContent = perfilNomeInput.value || "Usuário";
  ivField("iv-editor-username").textContent = "@" + perfilUsuarioInput.value;
}
function abrirEditorPerfil() {
  if (!auth.currentUser || perfilEditor.open) return;
  const perfil = perfilAtual || obterPerfil(auth.currentUser.uid);
  perfilEdicaoBase = { nome: perfil?.nome || auth.currentUser.displayName || "Usuário", username: perfil?.username || "", foto: perfil?.foto || "" };
  perfilNomeInput.value = perfilEdicaoBase.nome;
  perfilUsuarioInput.value = perfilEdicaoBase.username;
  ivLoadEditorExtras(perfil,auth.currentUser.uid);
  fotoPerfilPendente = undefined;
  perfilFotoInput.value = "";
  mensagemPerfil("");
  perfilAviso.textContent = "";
  atualizarFotoEditor();
  perfilEditor.showModal();
  ivEditorViewport(); ivProfileSaveState(); perfilEditor.querySelector(".iv-editor-scroll").scrollTop=0;
  document.body.classList.add("perfil-editor-aberto");
  document.getElementById("perfil-fechar-editor").focus({ preventScroll: true });
  if (location.hash !== "#editar-perfil") history.pushState(null, "", "#editar-perfil");
}
function fecharEditorPerfil(forcar = false, navegar = true) {
  if (!perfilEditor.open) return true;
  if (!forcar) {
    if (perfilSalvando) return false;
    const alterado = ivEditorExtrasChanged() || perfilFotoProcessando || perfilNomeInput.value !== perfilEdicaoBase.nome || perfilUsuarioInput.value !== perfilEdicaoBase.username || (fotoPerfilPendente !== undefined && fotoPerfilPendente !== perfilEdicaoBase.foto);
    if (alterado && !window.confirm("Descartar as alterações não salvas?")) return false;
  }
  perfilFotoVersao++;
  perfilFotoProcessando = false;
  btnSalvarPerfil.disabled = false;
  fotoPerfilPendente = undefined;
  ivResetEditorExtras();
  perfilEditor.close();
  document.body.classList.remove("perfil-editor-aberto");
  perfilEdicaoBase = null;
  if (navegar && location.hash === "#editar-perfil") history.replaceState(null, "", "#perfil");
  perfilEditar.focus({ preventScroll: true });
  return true;
}
window.solicitarFechamentoPerfil = () => fecharEditorPerfil(false, false);
window.abrirEditorPerfil = abrirEditorPerfil;
perfilEditar.addEventListener("click", abrirEditorPerfil);
document.getElementById("perfil-fechar-editor").addEventListener("click", () => fecharEditorPerfil());
ivField("iv-editor-cancel").addEventListener("click", () => fecharEditorPerfil());
perfilUsuarioInput.addEventListener("input", atualizarFotoEditor);
perfilEditor.addEventListener("cancel", event => { event.preventDefault(); fecharEditorPerfil(); });
perfilEditor.addEventListener("click", event => {
  if (event.target !== perfilEditor) return;
  const r = perfilEditor.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) fecharEditorPerfil();
});
document.getElementById("perfil-escolher-foto").addEventListener("click", () => { if (!perfilSalvando) perfilFotoInput.click(); });
perfilNomeInput.addEventListener("input", atualizarFotoEditor);
perfilFotoInput.addEventListener("change", async () => {
  const arquivo = perfilFotoInput.files?.[0];
  if (!arquivo || perfilSalvando) return;
  const versao = ++perfilFotoVersao;
  perfilFotoProcessando = true;
  ivProfileSaveState();
  try {
    mensagemPerfil("Preparando foto...");
    const foto = await comprimirFotoPerfil(arquivo);
    if (versao !== perfilFotoVersao || !perfilEditor.open) return;
    fotoPerfilPendente = foto;
    atualizarFotoEditor();
    mensagemPerfil("");
  } catch (erro) {
    if (versao === perfilFotoVersao) mensagemPerfil(erro.message || "Não foi possível preparar a foto.", "erro");
  } finally {
    if (versao === perfilFotoVersao) {
      perfilFotoProcessando = false;
      ivProfileSaveState();
      perfilFotoInput.value = "";
    }
  }
});
perfilRemoverFoto.addEventListener("click", () => {
  if (perfilSalvando) return;
  perfilFotoVersao++;
  perfilFotoProcessando = false;
  ivProfileSaveState();
  fotoPerfilPendente = "";
  perfilFotoInput.value = "";
  atualizarFotoEditor();
  mensagemPerfil("A foto será removida quando você salvar.");
});
ivField('iv-profile-bio').addEventListener('input',ivUpdateBioCount);
ivField('iv-cover-select').addEventListener('click',()=>{if(!perfilSalvando)ivField('iv-cover-file').click();});
ivField('iv-cover-reset').addEventListener('click',()=>{if(perfilSalvando)return;++ivCoverToken;ivCoverDraft='';ivCoverBusy=false;ivEditorCoverResetState();ivCoverImage(ivField('iv-editor-banner'),'');ivField('iv-cover-file').value='';ivProfileSaveState();mensagemPerfil('A capa verde será restaurada ao salvar.');});
ivField('iv-cover-file').addEventListener('change',async()=>{
  const file=ivField('iv-cover-file').files?.[0]; if(!file||perfilSalvando)return;
  const token=++ivCoverToken;ivCoverBusy=true;ivProfileSaveState();mensagemPerfil('Preparando capa...');
  try{const data=await ivCompressCover(file);if(token!==ivCoverToken||!perfilEditor.open)return;ivCoverDraft=data;ivEditorCoverResetState();ivCoverImage(ivField('iv-editor-banner'),data);mensagemPerfil('');}
  catch(err){if(token===ivCoverToken)mensagemPerfil(err.message||'Não foi possível preparar a capa.','erro');}
  finally{if(token===ivCoverToken){ivCoverBusy=false;ivField('iv-cover-file').value='';ivProfileSaveState();}}
});
formPerfil?.addEventListener("submit", async event => {
  event.preventDefault();
  if (btnSalvarPerfil.disabled) return;
  const usuario = auth.currentUser;
  if (!usuario) return mensagemPerfil("Faça login novamente.", "erro");
  const nomePerfil = perfilNomeInput.value.trim();
  const username = perfilUsuarioInput.value.trim();
  if (!nomePerfil || nomePerfil.length > 40) {
    return mensagemPerfil("Digite um nome de perfil com até 40 caracteres.", "erro");
  }
  if (!usernameValido(username)) {
    return mensagemPerfil("Use de 3 a 24 caracteres, somente letras minúsculas, números, ponto, _ ou -.", "erro");
  }
  const bio=ivField('iv-profile-bio').value.trim();
  const linkRaw=ivField('iv-profile-link').value.trim(), link=ivProfileLinkValue(linkRaw);
  if (bio.length>150) return mensagemPerfil('Use até 150 caracteres na bio.','erro');
  if (linkRaw && (!link || link.length>200)) return mensagemPerfil('Informe um link HTTPS válido de até 200 caracteres.','erro');
  const extras={bio,link,capa:ivCoverDraft};
  const fotoFinal = fotoPerfilPendente === undefined
    ? (perfilAtual?.foto || "")
    : fotoPerfilPendente;
  try {
    perfilSalvando = true;
    ivProfileSaveState();
    perfilNomeInput.readOnly = perfilUsuarioInput.readOnly = true;
    document.getElementById("perfil-escolher-foto").disabled = perfilRemoverFoto.disabled = true;
    btnSalvarPerfil.textContent = "Salvando...";
    mensagemPerfil("");
    for(const id of ['iv-profile-bio','iv-profile-link','iv-cover-select','iv-cover-reset']) ivField(id).disabled=true;
    await salvarPerfilNoFirestore(usuario, nomePerfil, username, fotoFinal, extras);
    if (auth.currentUser?.uid !== usuario.uid) return;
    await carregarPerfilAtual(usuario);
    if (auth.currentUser?.uid !== usuario.uid) return;
    atualizarInterfaceUsuario(usuario);
    fecharEditorPerfil(true);
    perfilAviso.textContent = "Perfil atualizado com sucesso.";
    perfilAviso.className = "perfil-mensagem perfil-mensagem-sucesso";
  } catch (erro) {
    console.error("Erro ao salvar perfil:", erro);
    if (erro?.codigoPerfil === "username-em-uso") mensagemPerfil("Esse nome de usuário já está em uso.", "erro");
    else if (erro?.codigoPerfil === "username-reservado") mensagemPerfil("Esse nome de usuário está reservado.", "erro");
    else mensagemPerfil(erro?.message || "Não foi possível salvar o perfil.", "erro");
  } finally {
    perfilSalvando = false;
    perfilNomeInput.readOnly = perfilUsuarioInput.readOnly = false;
    document.getElementById("perfil-escolher-foto").disabled = perfilRemoverFoto.disabled = false;
    btnSalvarPerfil.disabled = false;
    for(const id of ['iv-profile-bio','iv-profile-link','iv-cover-select','iv-cover-reset']) ivField(id).disabled=false;
    ivProfileSaveState();
    btnSalvarPerfil.textContent = "Salvar alterações";
  }
});

postTexto.addEventListener("input", () => {
  contadorTexto.textContent = `${postTexto.value.length} / 1500`;
});
formPublicacao.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (btnPublicar.disabled || criarPublicacao.hidden || !usuarioPodeInteragir()) return;
  const usuario = auth.currentUser;
  const titulo = postTitulo.value.trim();
  const texto = postTexto.value.trim();
  const arquivosImagem = composerFotos.map(foto => foto.arquivo);
  if (!titulo || !texto) {
    mostrarErroComposer("Preencha título e conteúdo.");
    return;
  }
  try {
    mostrarErroComposer();
    for (const campo of [btnPublicar, btnCancelarPublicacao, postTitulo, postTexto, composerAddImage, postImagemInput]) campo.disabled = true;
    renderizarFotosComposer();
    const fotos = [];
    for (const arquivo of arquivosImagem) {
      btnPublicar.textContent = `Foto ${fotos.length+1}/${arquivosImagem.length}…`;
      fotos.push(await comprimirImagem(arquivo, arquivosImagem.length > 1 ? 160000 : LIMITE_IMAGEM_DATA_URL));
    }
    if (auth.currentUser?.uid !== usuario.uid || criarPublicacao.hidden) throw new Error("Sessão alterada. Entre novamente.");
    btnPublicar.textContent = "Publicando…";
    await criarComMencoes(collection(db, "posts"), {
      uid: usuario.uid,
      autor: obterNomePerfilAtual(),
      titulo,
      texto,
      imagem: fotos[0] || "",
      ...(fotos.length > 1 ? { imagens: fotos.slice(1) } : {}),
      criadoEm: serverTimestamp()
    }, { tipo: "post" });
    fecharCriacaoPublicacao();
    mostrarMensagem("Publicação enviada! 🌱");
  } catch (erro) {
    console.error("Erro ao publicar:", erro);
    const detalhe = erro?.message && !erro?.code ? erro.message : (erro.code || "erro");
    mostrarErroComposer(`Não foi possível publicar (${detalhe}). Tente novamente.`);
  } finally {
    for (const campo of [btnPublicar, btnCancelarPublicacao, postTitulo, postTexto, composerAddImage, postImagemInput]) campo.disabled = false;
    btnPublicar.textContent = "Publicar";
    renderizarFotosComposer();
  }
});

// --- Atividade do próprio perfil (sem novos listeners permanentes) ---
let perfilPostsLimite = 5;
let perfilAtividadeUid = "";
let perfilAtividadeChave = "";
let perfilAtividadeVersao = 0;
let perfilAtividadeTimer = 0;
const perfilListaPosts = document.getElementById("perfil-lista-posts");
const perfilMaisPosts = document.getElementById("perfil-mais-posts");
const perfilStatsStatus = document.getElementById("perfil-estatisticas-status");
function postsDoPerfil() { return postsSalvos.filter(post => post.uid === auth.currentUser?.uid); }
function renderizarPostsPerfil(posts) {
  perfilListaPosts.replaceChildren();
  if (!posts.length) {
    const vazio = document.createElement("p");
    vazio.textContent = "Você ainda não publicou na comunidade.";
    perfilListaPosts.append(vazio);
  }
  for (const post of posts.slice(0, perfilPostsLimite)) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "perfil-post-item";
    const texto = document.createElement("span");
    texto.className = "ig-tile-copy";
    const titulo = document.createElement("strong");
    titulo.textContent = post.titulo || "Publicação";
    const data = document.createElement("small");
    data.textContent = formatarData(post.criadoEm);
    const excerpt = document.createElement("span"); excerpt.className = "ig-tile-excerpt"; excerpt.textContent = post.texto || "";
    texto.append(titulo, excerpt, data);
    if (post.imagem) { const img = document.createElement("img"); img.src = post.imagem; img.alt = ""; img.loading = "lazy"; botao.classList.add("ig-tile-image"); botao.append(img); marcarCarrosselPerfil(botao,post); }
    botao.setAttribute("aria-label", `Abrir publicação: ${post.titulo || "Publicação"}`);
    const seta = document.createElement("span");
    seta.textContent = "›"; seta.className = "ig-tile-arrow";
    seta.setAttribute("aria-hidden", "true");
    botao.append(texto, seta);
    botao.addEventListener("click", () => {
      window.showPage?.("comunidade");
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const card = document.getElementById(`post-${post.id}`);
        if (card) { soSalvos = false; temaFeed = ""; limparBuscaFeed(); atualizarFiltrosFeed(); card.scrollIntoView({ block: "start", behavior: "instant" }); card.setAttribute("tabindex", "-1"); card.focus({ preventScroll: true }); }
      }));
    });
    perfilListaPosts.append(botao);
  }
  perfilMaisPosts.hidden = posts.length <= perfilPostsLimite;
}
function atualizarAtividadesPerfil(forcar = false) {
  const uid = auth.currentUser?.uid || "";
  if (uid !== perfilAtividadeUid) {
    perfilAtividadeUid = uid;
    perfilAtividadeChave = "";
    perfilAtividadeVersao++;
    clearTimeout(perfilAtividadeTimer);
    perfilPostsLimite = 5;
    perfilListaPosts.textContent = "Carregando publicações...";
    perfilMaisPosts.hidden = true;
    for (const id of ["posts", "curtidas", "comentarios"]) document.getElementById(`perfil-total-${id}`).textContent = "—";
    perfilStatsStatus.textContent = "";
  }
  if (!uid || !(document.getElementById("perfil").classList.contains("active") || (document.body.dataset.activePage === "configuracoes" && !document.querySelector('[data-iv-settings-panel="atividade"]').hidden)) || !postsCarregados) return;
  const posts = postsDoPerfil();
  renderizarPostsPerfil(posts);
  document.getElementById("perfil-total-posts").textContent = String(posts.length);
  const chave = JSON.stringify(posts.map(p => p.id));
  if (!forcar && chave === perfilAtividadeChave) return;
  perfilAtividadeChave = chave;
  const versao = ++perfilAtividadeVersao;
  clearTimeout(perfilAtividadeTimer);
  perfilStatsStatus.textContent = "Atualizando estatísticas...";
  document.getElementById("perfil-total-curtidas").textContent = "—";
  document.getElementById("perfil-total-comentarios").textContent = "—";
  perfilAtividadeTimer = setTimeout(async () => {
    let curtidas = 0, comentarios = 0, erroCurtidas = false, erroComentarios = false;
    const valido = () => versao === perfilAtividadeVersao && auth.currentUser?.uid === uid;
    for (const post of posts) {
      if (!valido()) return;
      try {
        const reacoes = await getDocs(collection(db, "posts", post.id, "reacoes"));
        reacoes.forEach(item => { if (item.data().tipo === "like") curtidas++; });
      } catch (erro) { erroCurtidas = true; console.error("Estatísticas de curtidas:", erro); }
      if (!valido()) return;
      try {
        const principais = await getDocs(collection(db, "posts", post.id, "comentarios"));
        comentarios += principais.size;
        for (const item of principais.docs) {
          if (!valido()) return;
          comentarios += (await getDocs(collection(db, "posts", post.id, "comentarios", item.id, "respostas"))).size;
        }
      } catch (erro) { erroComentarios = true; console.error("Estatísticas de comentários:", erro); }
    }
    if (!valido()) return;
    document.getElementById("perfil-total-curtidas").textContent = erroCurtidas ? "—" : String(curtidas);
    document.getElementById("perfil-total-comentarios").textContent = erroComentarios ? "—" : String(comentarios);
    perfilStatsStatus.textContent = erroCurtidas || erroComentarios ? "Alguns dados não puderam ser carregados." : "";
  }, 100);
}
perfilMaisPosts.addEventListener("click", () => { perfilPostsLimite += 5; renderizarPostsPerfil(postsDoPerfil()); });
document.getElementById("perfil-atualizar-estatisticas").addEventListener("click", () => atualizarAtividadesPerfil(true));
document.getElementById("perfil-sair").addEventListener("click", async () => {
  const button = document.getElementById("perfil-sair");
  button.disabled = true;
  try { await signOut(auth); if (document.body.dataset.activePage === "configuracoes") window.showPage?.("perfil"); } catch (erro) { document.getElementById("iv-settings-error").textContent = "Não foi possível sair. Tente novamente."; } finally { button.disabled = false; }
});
perfilAdmin.addEventListener("click", () => { if (usuarioEhAdmin()) abrirAdminModal(); });
document.addEventListener("site:pagechange", event => {
  if (event.detail.page === "perfil") atualizarAtividadesPerfil(true);
  else { perfilAtividadeVersao++; clearTimeout(perfilAtividadeTimer); perfilAtividadeChave = ""; }
});

// --- Feed e publicações ---
const iconesFeed = {
  like: '<path d="M7 10v11H3V10zM7 20h12a2 2 0 0 0 2-2l1-7a2 2 0 0 0-2-2h-5l1-5a2 2 0 0 0-3-2l-6 8"/>',
  dislike: '<path d="M7 14V3H3v11zM7 4h12a2 2 0 0 1 2 2l1 7a2 2 0 0 1-2 2h-5l1 5a2 2 0 0 1-3 2l-6-8"/>',
  comment: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',
  heart: '<path d="M20.8 8.6c0 4-4.4 7.6-8.8 11.4C7.6 16.2 3.2 12.6 3.2 8.6a4.8 4.8 0 0 1 8.8-2.7 4.8 4.8 0 0 1 8.8 2.7Z"/>',
  share: '<path d="M12 16V3m-5 5 5-5 5 5M5 13v7h14v-7"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
};
function iconeFeed(nome) {
  const span = document.createElement("span");
  span.className = "feed-icon";
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconesFeed[nome]}</svg>`;
  return span;
}
function tempoRelativo(timestamp) {
  if (!timestamp?.toMillis) return "Agora";
  const minutos = Math.max(0, Math.floor((Date.now() - timestamp.toMillis()) / 60000));
  if (minutos < 1) return "Agora";
  if (minutos < 60) return `há ${minutos} min`;
  if (minutos < 1440) return `há ${Math.floor(minutos / 60)} h`;
  if (minutos < 10080) return `há ${Math.floor(minutos / 1440)} d`;
  return timestamp.toDate().toLocaleDateString("pt-BR");
}
let dialogComentarios = null;
// Mantém o compositor visível quando o teclado ocupa parte da tela.
function ajustarViewportComentarios() {
  const dialog = dialogComentarios;
  if (!dialog?.open) return;
  const viewport = window.visualViewport;
  const altura = viewport?.height || window.innerHeight;
  const base = document.documentElement.clientHeight;
  const escalaNormal = !viewport || Math.abs(viewport.scale - 1) < .01;
  const teclado = escalaNormal && base - altura > 100;
  dialog.style.setProperty("--comments-vh", `${Math.floor(altura)}px`);
  dialog.style.setProperty("--comments-bottom", `${escalaNormal ? Math.max(0, base - altura - (viewport?.offsetTop || 0)) : 0}px`);
  dialog.classList.toggle("comments-keyboard", teclado);
}
window.visualViewport?.addEventListener("resize", ajustarViewportComentarios, {passive:true});
window.visualViewport?.addEventListener("scroll", ajustarViewportComentarios, {passive:true});
window.addEventListener("resize", ajustarViewportComentarios, {passive:true});
function fecharComentariosAtivos() {
  if (dialogComentarios?.open) dialogComentarios.close();
}
function chaveSalvos() { return `iv-salvos:${auth.currentUser?.uid || "visitante"}`; }
function lerSalvos() {
  try { const dados = JSON.parse(localStorage.getItem(chaveSalvos()) || "[]"); return new Set(Array.isArray(dados) ? dados : []); }
  catch { return new Set(); }
}
let soSalvos = false;
let temaFeed = "";
let buscaFeed = "";
let hashtagFeed = "";
let hashtagIndexSource = null, hashtagIndex = new Map(), hashtagsByPost = new Map();
const campoBuscaFeed = document.getElementById("feed-busca");
function limparBuscaFeed() {
  sairHashtag();
  buscaFeed = "";
  if (campoBuscaFeed) campoBuscaFeed.value = "";
}
const normalizarBuscaFeed = texto => String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Hashtags ficam no texto original, sem novas leituras ou gravações no Firestore.
const normalizarHashtag = texto => String(texto || "").normalize("NFC").toLocaleLowerCase("pt-BR");
function tokensHashtag(texto) {
  const re = /(?<![\p{L}\p{N}\p{M}_#@])#([\p{L}\p{N}_][\p{L}\p{N}\p{M}_]{0,49})(?![\p{L}\p{N}\p{M}_])/gu;
  return Array.from(String(texto || "").matchAll(re), m => ({inicio:m.index, fim:m.index+m[0].length, literal:m[0], tag:normalizarHashtag(m[1])}));
}
function indexarHashtags() {
  if (hashtagIndexSource === postsSalvos) return hashtagIndex;
  hashtagIndexSource = postsSalvos; hashtagIndex = new Map(); hashtagsByPost = new Map();
  for (const post of postsSalvos) {
    if(ivBlocked(post.uid))continue;
    const tags = new Map(tokensHashtag(`${post.titulo || ""}\n${post.texto || ""}`).map(t=>[t.tag,t.literal]));
    hashtagsByPost.set(post.id,new Set(tags.keys()));
    for (const [tag,literal] of tags) {
      const info = hashtagIndex.get(tag) || {tag,literal,count:0};
      info.count++; hashtagIndex.set(tag,info);
    }
  }
  return hashtagIndex;
}
function hashtagsOrdenadas() {
  return [...indexarHashtags().values()].sort((a,b)=>b.count-a.count || a.tag.localeCompare(b.tag,"pt-BR"));
}
function hashtagDaRota() {
  if (!location.hash.startsWith("#hashtag/")) return "";
  try { const tag=decodeURIComponent(location.hash.slice(9)); return /^[\p{L}\p{N}_][\p{L}\p{N}\p{M}_]{0,49}$/u.test(tag) ? normalizarHashtag(tag) : ""; }
  catch { return ""; }
}
function sairHashtag() {
  hashtagFeed = "";
  if (location.hash.startsWith("#hashtag/")) history.replaceState(null,"","#comunidade");
}
function abrirHashtag(tag) {
  fecharComentariosAtivos();
  window.showPage?.(`hashtag/${encodeURIComponent(tag)}`);
}
function atualizarAreaHashtags(visiveis) {
  const area=document.getElementById("iv-hashtag-page"), lista=document.getElementById("iv-hashtag-trends-list");
  area.hidden = !hashtagFeed;
  if (hashtagFeed) {
    document.getElementById("iv-hashtag-title").textContent=indexarHashtags().get(hashtagFeed)?.literal || `#${hashtagFeed}`;
    document.getElementById("iv-hashtag-count").textContent=postsCarregados ? `${visiveis} ${visiveis===1?"publicação":"publicações"}` : "Carregando publicações…";
  }
  const tags=hashtagsOrdenadas().slice(0,8);
  const assinatura=JSON.stringify([hashtagFeed,postsCarregados,tags]);
  if(lista.dataset.signature===assinatura)return;
  lista.dataset.signature=assinatura; lista.replaceChildren();
  if(!tags.length){const empty=document.createElement("p");empty.textContent=postsCarregados?"Ainda não há hashtags nas publicações.":"Carregando assuntos…";lista.append(empty);return;}
  for(const info of tags){
    const a=document.createElement("a");a.href=`#hashtag/${encodeURIComponent(info.tag)}`;a.className="iv-hashtag-chip";
    a.textContent=info.literal; const count=document.createElement("small");count.textContent=String(info.count);a.append(count);
    a.setAttribute("aria-label",`${info.literal}: ${info.count} publicações`);
    if(info.tag===hashtagFeed)a.setAttribute("aria-current","page");
    a.addEventListener("click",event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();abrirHashtag(info.tag);});lista.append(a);
  }
}
function sincronizarRotaHashtag() {
  const tag=hashtagDaRota();
  if(tag!==hashtagFeed){
    hashtagFeed=tag;soSalvos=false;temaFeed="";buscaFeed="";campoBuscaFeed.value="";
    if(tag){ordenacaoAtual="recentes";document.querySelectorAll(".filtro-post").forEach(b=>{const ativo=b.dataset.order==="recentes";b.classList.toggle("ativo",ativo);b.setAttribute("aria-pressed",String(ativo));});reordenarCards();}
  }
  atualizarFiltrosFeed();
}
function atualizarFiltrosFeed() {
  const salvos = lerSalvos();
  let visiveis = 0;
  indexarHashtags();
  const termos = buscaFeed.split(/\s+/).filter(Boolean);
  const termosTags=termos.filter(t=>t.startsWith("#")&&t.length>1).map(t=>normalizarHashtag(t.slice(1)));
  const termosTexto=termos.filter(t=>!t.startsWith("#")).map(t=>normalizarBuscaFeed(t).replace(/@/g,""));
  for (const post of postsSalvos) {
    const card = cardsPorPost.get(post.id)?.card;
    if (!card) continue;
    const salvo = salvos.has(post.id);
    const botao = card.querySelector(".post-salvar");
    botao?.setAttribute("aria-pressed", String(salvo));
    botao?.setAttribute("aria-label", salvo ? "Remover dos salvos" : "Salvar publicação neste dispositivo");
    const textoPost = normalizarBuscaFeed(`${post.titulo || ""} ${post.texto || ""}`);
    const autorPost = normalizarBuscaFeed(`${obterNomePorUid(post.uid, post.autor || "")} ${obterUsernamePorUid(post.uid, "")}`);
    const tags=hashtagsByPost.get(post.id)||new Set();
    const correspondeBusca = termosTexto.every(termo => `${textoPost} ${autorPost}`.includes(termo)) && termosTags.every(termo=>[...tags].some(tag=>normalizarBuscaFeed(tag).startsWith(normalizarBuscaFeed(termo))));
    card.hidden = Boolean(ivBlocked(post.uid) || (ordenacaoAtual === "seguindo" && (!followOwnReady || followOwner !== auth.currentUser?.uid || !followOwn.has(post.uid))) || (soSalvos && !salvo) || (temaFeed && !textoPost.includes(normalizarBuscaFeed(temaFeed))) || (hashtagFeed && !tags.has(hashtagFeed)) || !correspondeBusca);
    if (!card.hidden) visiveis++;
  }
  const estado = document.getElementById("feed-filtro-vazio");
  if (estado) {
    estado.hidden = !postsCarregados || !!visiveis || (ordenacaoAtual !== "seguindo" && (!postsSalvos.length || (!soSalvos && !temaFeed && !buscaFeed && !hashtagFeed)));
    estado.textContent = ordenacaoAtual === "seguindo" && !followOwnReady ? (followOwnError ? "Não foi possível carregar quem você segue. Confira as permissões e tente novamente." : "Carregando quem você segue…") : hashtagFeed ? "Ainda não há publicações com esta hashtag." : buscaFeed ? "Nenhuma publicação corresponde à sua busca." : ordenacaoAtual === "seguindo" ? "Ainda não há publicações de pessoas que você segue." : "Nenhuma publicação neste filtro.";
  }
  const statusBusca = document.getElementById("feed-busca-status");
  if (statusBusca) statusBusca.textContent = buscaFeed && postsCarregados ? `${visiveis} ${visiveis === 1 ? "publicação encontrada" : "publicações encontradas"}` : "";
  document.getElementById("feed-salvos")?.setAttribute("aria-pressed", String(soSalvos));
  document.getElementById("feed-todos")?.setAttribute("aria-pressed", String(!soSalvos && !temaFeed && !hashtagFeed));
  document.getElementById("feed-todos")?.classList.toggle("iv-reset-needed", Boolean(soSalvos || temaFeed || hashtagFeed || buscaFeed));
  document.querySelectorAll("[data-tema-feed]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.temaFeed === temaFeed)));
  atualizarAreaHashtags(visiveis);
  document.querySelectorAll("[data-tema-contagem]").forEach(el => {
    el.textContent = String(postsSalvos.filter(post => normalizarBuscaFeed(`${post.titulo} ${post.texto}`).includes(normalizarBuscaFeed(el.dataset.temaContagem))).length);
  });
}
document.getElementById("feed-salvos")?.addEventListener("click", () => { sairHashtag(); soSalvos = !soSalvos; temaFeed = ""; atualizarFiltrosFeed(); });
document.getElementById("feed-todos")?.addEventListener("click", () => { soSalvos = false; temaFeed = ""; limparBuscaFeed(); atualizarFiltrosFeed(); });
document.querySelectorAll("[data-tema-feed]").forEach(b => b.addEventListener("click", () => { sairHashtag(); temaFeed = temaFeed === b.dataset.temaFeed ? "" : b.dataset.temaFeed; soSalvos = false; atualizarFiltrosFeed(); }));
campoBuscaFeed?.addEventListener("input", () => {
  sairHashtag();
  buscaFeed = campoBuscaFeed.value.trim();
  atualizarFiltrosFeed();
});
window.matchMedia("(max-width: 860px)").addEventListener("change", event => {
  if (event.matches && (temaFeed || buscaFeed)) {
    temaFeed = ""; limparBuscaFeed(); atualizarFiltrosFeed();
  }
});
let ultimoLinkPost = "";
function abrirPostCompartilhado() {
  const hash = location.hash;
  if (!hash.startsWith("#post-")) { ultimoLinkPost = ""; return; }
  if (ultimoLinkPost === hash || !postsCarregados) return;
  const card = document.getElementById(hash.slice(1));
  ultimoLinkPost = hash;
  if (!card || ivBlocked(postsSalvos.find(p=>p.id===hash.slice(6))?.uid)) { mostrarMensagem("Esta publicação não está disponível.", "aviso"); return; }
  soSalvos = false; temaFeed = ""; limparBuscaFeed(); followResetFeed(); atualizarFiltrosFeed();
  card.scrollIntoView({block: "center", behavior: "instant"});
  card.classList.add("post-destaque-notificacao");
  setTimeout(() => card.classList.remove("post-destaque-notificacao"), 1800);
}
function ivSharedPostCard(post, onOpen=null) {
  if(post && !ivPrivacyAllowed(post.uid) && (!usuarioEhAdmin()||onOpen))post=null;
  const card=document.createElement(onOpen && post?'button':'div');
  card.className='ivs-post-card';if(post)card.dataset.ivSharedOwner=post.uid;
  if(onOpen && post){card.type='button';card.setAttribute('aria-label','Abrir publicação original');card.addEventListener('click',onOpen);}
  const add=(tag,cls,text)=>{const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  if(!post){card.append(add('strong','ivs-post-title','Publicação indisponível'),add('small','ivs-post-excerpt','A publicação original não está mais disponível.'));return card;}
  const head=add('div','ivs-post-head'), avatar=add('span','ivs-post-avatar'), author=add('span','ivs-post-author',obterNomePorUid(post.uid,post.autor||'Usuário'));
  aplicarAvatar(avatar,post.uid,post.autor||'Usuário');head.append(avatar,author);card.append(head);
  const src=fotosDoPost(post)[0];
  if(typeof src==='string'&&(/^(data:image\/(jpeg|png|webp|gif);base64,|https:\/\/)/i).test(src)){
    const img=add('img','ivs-post-image');img.alt='Foto da publicação';img.src=src;img.addEventListener('error',()=>img.remove(),{once:true});card.append(img);
  }
  const body=add('div','ivs-post-body');body.append(add('strong','ivs-post-title',String(post.titulo||'Publicação').slice(0,100)));
  if(post.texto)body.append(add('small','ivs-post-excerpt',String(post.texto).slice(0,160)));
  body.append(add('span','ivs-post-link',onOpen?'Ver publicação →':'Publicação da comunidade'));card.append(body);return card;
}
async function compartilharPost(post) {
  const url = new URL(location.href);
  url.hash = `post-${post.id}`;
  try {
    if (navigator.share) { await navigator.share({title: post.titulo || "Inovação Verde", url: url.href}); return; }
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url.href); mostrarMensagem("Link da publicação copiado."); return; }
  } catch (erro) { if (erro.name === "AbortError") return; }
  window.prompt("Copie o link da publicação:", url.href);
}

const filtrosComunidade = document.querySelector(".filtros-comunidade");
filtrosComunidade?.addEventListener("click", event => {
  const botao = event.target.closest(".filtro-post");
  if (!botao || !filtrosComunidade.contains(botao)) return;
  if (botao.dataset.order === "seguindo" && !auth.currentUser) { abrirJanelaAuth("login", "Entre para acompanhar quem você segue."); return; }
  document.querySelectorAll(".filtro-post").forEach(btn => {
    btn.classList.toggle("ativo", btn === botao);
    btn.setAttribute("aria-pressed", String(btn === botao));
  });
  ordenacaoAtual = botao.dataset.order || "recentes";

  reordenarCards(); atualizarFiltrosFeed();
});

// Firestore rules are not filters: subscribe only to permitted author IDs.
const ivPostSubscriptions = new Map();
let ivPrivacySession = '', ivPrivacyInitialized = false;
function ivIsPrivate(uid){return perfisUsuarios.get(uid)?.privateAccount===true;}
function ivPrivacyAllowed(uid){
  if(!uid||ivBlocked(uid))return false;
  const me=auth.currentUser?.uid;
  if(me===uid)return true;
  if(!publicProfileUsersReady||publicProfileUsersError||!perfisUsuarios.has(uid))return false;
  return !ivIsPrivate(uid)||(!!me&&followOwner===me&&followOwnReady&&!followOwnError&&followOwn.has(uid));
}
function ivAllowedAuthors(){return [...new Set([...perfisUsuarios.keys(),auth.currentUser?.uid].filter(Boolean))].filter(ivPrivacyAllowed);}
function ivCloseSubscriptions(map){for(const e of map.values())e.stop?.();map.clear();}
function ivSyncAuthors(map,ids,makeQuery,onChange){
  const wanted=new Set(ids);let changed=false;
  for(const [uid,e] of map)if(!wanted.has(uid)){e.stop?.();map.delete(uid);changed=true;}
  for(const uid of wanted){if(map.has(uid))continue;const e={rows:[],ready:false,error:false,stop:null};map.set(uid,e);changed=true;
    e.stop=onSnapshot(makeQuery(uid),{includeMetadataChanges:true},snap=>{
      if(map.get(uid)!==e)return;
      // Do not display cached results before the server confirms this session's access.
      if(snap.metadata.fromCache){if(e.ready){e.rows=[];e.ready=false;onChange();}return;}
      e.rows=snap.docs.map(d=>({id:d.id,...d.data()}));e.ready=true;e.error=false;onChange();
    },err=>{if(map.get(uid)!==e)return;e.rows=[];e.ready=true;e.error=true;console.warn('Consulta por autor:',err.code);onChange();});
  }
  if(changed)onChange();
}
function ivPublishPosts(){
  postsSalvos=[...ivPostSubscriptions.values()].flatMap(e=>e.rows).filter(p=>ivPrivacyAllowed(p.uid)).sort((a,b)=>(b.criadoEm?.toMillis?.()||0)-(a.criadoEm?.toMillis?.()||0));
  // Immediately remove revoked items from the DOM and close their comment dialogs.
  const allowed=new Set(postsSalvos.map(p=>p.id));for(const id of cardsPorPost.keys())if(!allowed.has(id)){liberarCardPost(id);estatisticasPosts.delete(id);}
  postsCarregados=publicProfileUsersReady&&[...ivPostSubscriptions.values()].every(e=>e.ready);
  publicProfilePostsError=publicProfileUsersError||[...ivPostSubscriptions.values()].some(e=>e.error);
  atualizarAtividadesPerfil();agendarRenderPosts();publicProfileRender();ivSearchRender();
}
function ivPrivacyRefresh(){
  const session=auth.currentUser?.uid||'guest';
  if(!ivPrivacyInitialized||ivPrivacySession!==session){ivPrivacyInitialized=true;ivPrivacySession=session;ivCloseSubscriptions(ivPostSubscriptions);ivPublishPosts();}
  if(!authResolvido||!publicProfileUsersReady||publicProfileUsersError){ivCloseSubscriptions(ivPostSubscriptions);ivPublishPosts();window.ivPrivateStoriesRefresh?.();return;}
  ivSyncAuthors(ivPostSubscriptions,ivAllowedAuthors(),uid=>query(collection(db,'posts'),where('uid','==',uid)),ivPublishPosts);
  window.ivPrivateStoriesRefresh?.();
}
// Cada publicação é dona das suas próprias consultas e elementos.
function liberarCardPost(postId) {
  const dialog = cardsPorPost.get(postId)?.card.querySelector(".dialog-comentarios");
  if (dialog?.open) { dialog.close(); if (dialogComentarios === dialog) dialogComentarios = null; document.body.classList.remove("comentarios-dialog-aberto"); }
  for (const listeners of [unsubscribeReacoes, unsubscribeContagemComentarios]) {
    listeners.get(postId)?.();
    listeners.delete(postId);
  }
  limparListenersCurtidasDoPost(postId);
  comentariosPrincipaisPorPost.delete(postId);
  versaoContagemComentarios.delete(postId);
  comentariosAbertos.delete(postId);
  carregamentosComentarios.delete(postId);
  for (const chave of respostasPorComentario.keys()) {
    if (chave.startsWith(`${postId}:`)) respostasPorComentario.delete(chave);
  }
  cardsPorPost.get(postId)?.card.remove();
  cardsPorPost.delete(postId);
}

function obterEstatisticas(postId) {
  if (!estatisticasPosts.has(postId)) {
    estatisticasPosts.set(postId, {
      likes: 0,
      dislikes: 0,
      score: 0,
      comentarios: 0
    });
  }
  return estatisticasPosts.get(postId);
}
// Uma única regra de ordenação para a montagem inicial e atualizações.
function compararCards(a, b) {
  const likesA = Number(a.dataset.likes || 0);
  const likesB = Number(b.dataset.likes || 0);
  const comentariosA = Number(a.dataset.comentarios || 0);
  const comentariosB = Number(b.dataset.comentarios || 0);
  if (ordenacaoAtual === "populares") {
    const diferenca = (likesB + comentariosB) - (likesA + comentariosA);
    if (diferenca) return diferenca;
    if (likesB !== likesA) return likesB - likesA;
    if (comentariosB !== comentariosA) return comentariosB - comentariosA;
  } else if (ordenacaoAtual === "curtidos" && likesB !== likesA) {
    return likesB - likesA;
  }
  return Number(b.dataset.criado || 0) - Number(a.dataset.criado || 0);
}

function reordenarCards() {
  if (!feed || dialogComentarios?.open) return;
  const cards = [...feed.querySelectorAll(":scope > .post-comunidade")].sort(compararCards);
  cards.forEach((card, indice) => {
    if (feed.children[indice] !== card) feed.insertBefore(card, feed.children[indice] || null);
  });
}

function assinaturaPost(post) {
  // Compare referências/valores sem serializar imagens Base64 a cada atualização.
  return [post.uid, post.autor, post.titulo, post.texto, post.imagem, ...fotosDoPost(post).slice(1),
    post.criadoEm?.toMillis?.() || 0, auth.currentUser?.uid || "", usuarioEhAdmin()];
}

function assinaturasIguais(anterior, atual) {
  return anterior?.length === atual.length && atual.every((valor, i) => valor === anterior[i]);
}

function atualizarAutorCard(card, post) {
  const nome = obterNomePorUid(post.uid, post.autor || "Usuário");
  const username = obterUsernamePorUid(post.uid, "");
  const verificado = uidEhAdminPublico(post.uid);
  const assinatura = [nome, username, obterFotoPorUid(post.uid), verificado];
  if (assinaturasIguais(card._assinaturaAutor, assinatura)) return;
  card._assinaturaAutor = assinatura;
  aplicarAvatar(card.querySelector(".post-avatar"), post.uid, nome);
  const linha = card.querySelector(".post-autor-linha");
  linha.querySelector("strong").textContent = nome;
  linha.querySelector(".selo-admin-verificado")?.remove();
  if (verificado) linha.appendChild(criarSeloVerificado());
  card.querySelector(".post-username").textContent = username ? `@${username}` : "";
}

function renderizarPosts() {
  if (!feed || !postsCarregados) return;
  const ids = new Set(postsSalvos.map(post => post.id));
  for (const id of cardsPorPost.keys()) {
    if (!ids.has(id)) {
      liberarCardPost(id);
      estatisticasPosts.delete(id);
    }
  }
  if (!postsSalvos.length) {
    if (!feed.querySelector(".feed-vazio") || feed.querySelector(".feed-skeleton")) {
      const vazio = document.createElement("div");
      vazio.className = "feed-vazio";
      vazio.textContent = publicProfilePostsError ? "Não foi possível carregar algumas publicações. Confira as regras do Firebase." : "Nenhuma publicação encontrada.";
      feed.replaceChildren(vazio);
    } else {
      feed.querySelector(".feed-vazio").textContent = publicProfilePostsError ? "Não foi possível carregar algumas publicações. Confira as regras do Firebase." : "Nenhuma publicação encontrada.";
    }
    atualizarFiltrosFeed();
    return;
  }
  feed.querySelector(".feed-vazio")?.remove();
  feed.querySelector(".feed-skeleton")?.remove();
  const novos = document.createDocumentFragment();
  for (const post of postsSalvos) {
    const assinatura = assinaturaPost(post);
    let registro = cardsPorPost.get(post.id);
    if (!registro || !assinaturasIguais(registro.assinatura, assinatura)) {
      const reabrir = comentariosAbertos.has(post.id);
      if (registro) liberarCardPost(post.id);
      const card = criarCardPost(post);
      registro = { card, assinatura };
      cardsPorPost.set(post.id, registro);
      novos.appendChild(card);
      if (reabrir) requestAnimationFrame(() => {
        if (card.isConnected) card.querySelector(".btn-comentar")?.click();
      });
    }
    atualizarAutorCard(registro.card, post);
  }
  feed.appendChild(novos);
  reordenarCards();
  atualizarFiltrosFeed();
  abrirPostCompartilhado();
}

// A navegação notifica o módulo sem depender de um novo acesso ao Firebase.
document.addEventListener("site:pagechange", event => {
  if (event.detail.page === "comunidade") { sincronizarRotaHashtag(); agendarRenderPosts(); }
  else { ultimoLinkPost = ""; fecharComentariosAtivos(); }
});

// A primeira foto permanece em imagem, mantendo compatibilidade com posts antigos.
function fotosDoPost(post) {
  return [post.imagem, ...(Array.isArray(post.imagens) ? post.imagens.slice(0,4) : [])].filter(src => typeof src === "string" && src.length > 0);
}
function marcarCarrosselPerfil(tile, post) {
  if (fotosDoPost(post).length < 2) return;
  const badge = document.createElement("span"); badge.className = "ig-gallery-badge";
  badge.setAttribute("aria-label", `${fotosDoPost(post).length} fotos`);
  badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="13" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  tile.append(badge);
}
function criarGaleriaPost(post, card) {
  const fotos = fotosDoPost(post);
  const miniatura = document.createElement("button"); miniatura.type = "button"; miniatura.className = "post-imagem-miniatura";
  const img = document.createElement("img"); img.className = "post-imagem"; img.loading = "lazy"; img.decoding = "async"; img.draggable = false;
  miniatura.append(img);
  let indice = 0, inicio = null, ignorarCliqueAte = 0, ultimoToque = null;
  const atualizarFoto = () => {
    img.src = fotos[indice]; img.alt = `Foto ${indice+1} de ${fotos.length}: ${post.titulo || "publicação"}`;
    miniatura.setAttribute("aria-label", `Foto ${indice+1} de ${fotos.length}. Dois toques para curtir a publicação`);
  };
  atualizarFoto();
  // Um toque não faz nada. Dois toques próximos apenas curtem, nunca descurtem.
  function curtirFoto() {
    if (!usuarioPodeInteragir()) return;
    miniatura.querySelector(".ig-double-like-heart")?.remove();
    const coracao = iconeFeed("heart");
    coracao.classList.add("ig-double-like-heart");
    miniatura.append(coracao);
    coracao.addEventListener("animationend", () => coracao.remove(), {once:true});
    setTimeout(() => coracao.remove(), 1000);
    void registrarReacao(post.id, "like", card, true);
  }
  miniatura.addEventListener("click", e => {
    const agora = Date.now();
    if (agora < ignorarCliqueAte) { ultimoToque = null; return; }
    // Enter/Espaço são alternativas acessíveis ao gesto de toque duplo.
    if (e.detail === 0) { ultimoToque = null; curtirFoto(); return; }
    const ponto = {tempo:agora, x:e.clientX, y:e.clientY, indice};
    if (ultimoToque && agora-ultimoToque.tempo <= 400 && ultimoToque.indice === indice
        && Math.hypot(ponto.x-ultimoToque.x,ponto.y-ultimoToque.y) <= 48) {
      ultimoToque = null;
      curtirFoto();
    } else ultimoToque = ponto;
  });
  if (fotos.length === 1) return miniatura;
  const galeria = document.createElement("div"); galeria.className = "ig-post-gallery"; galeria.setAttribute("role","group"); galeria.setAttribute("aria-label","Carrossel de fotos");
  const palco = document.createElement("div"); palco.className = "ig-gallery-stage"; palco.append(miniatura);
  const contador = document.createElement("span"); contador.className = "ig-gallery-counter"; contador.setAttribute("aria-live","polite");
  const anterior = document.createElement("button"), proxima = document.createElement("button");
  for (const [btn, cls, label, texto] of [[anterior,"prev","Foto anterior","‹"],[proxima,"next","Próxima foto","›"]]) { btn.type="button"; btn.className=`ig-gallery-arrow ${cls}`; btn.setAttribute("aria-label",label); btn.textContent=texto; }
  const pontos = document.createElement("div"); pontos.className="ig-gallery-dots";
  const botoes = fotos.map((_,i) => { const btn=document.createElement("button"); btn.type="button"; btn.setAttribute("aria-label",`Ver foto ${i+1}`); btn.addEventListener("click",()=>ir(i)); pontos.append(btn); return btn; });
  function ir(n) {
    ultimoToque=null; indice=Math.max(0,Math.min(fotos.length-1,n)); atualizarFoto(); contador.textContent=`${indice+1}/${fotos.length}`;
    anterior.disabled=indice===0; proxima.disabled=indice===fotos.length-1;
    botoes.forEach((btn,i)=>btn.setAttribute("aria-current",i===indice?"true":"false"));
  }
  anterior.addEventListener("click",()=>ir(indice-1)); proxima.addEventListener("click",()=>ir(indice+1));
  galeria.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();ir(indice+(e.key==="ArrowLeft"?-1:1));}});
  miniatura.addEventListener("touchstart",e=>{inicio=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
  miniatura.addEventListener("touchcancel",()=>{inicio=null;ultimoToque=null;});
  miniatura.addEventListener("touchend",e=>{if(!inicio)return;const t=e.changedTouches[0];const dx=t.clientX-inicio.x,dy=t.clientY-inicio.y;inicio=null;if(Math.hypot(dx,dy)>18){ultimoToque=null;ignorarCliqueAte=Date.now()+350;}if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.25){ir(indice+(dx<0?1:-1));}},{passive:true});
  palco.append(contador,anterior,proxima); galeria.append(palco,pontos); ir(0); return galeria;
}
function criarCardPost(post) {
  const card = document.createElement("article");
  card.className = "post-comunidade ig-feed-post";
  card.classList.toggle("ig-feed-with-image", Boolean(post.imagem));
  card.id = `post-${post.id}`;
  card.dataset.postUid = post.uid || "";
  card.dataset.minhaReacao = "";
  const stats = obterEstatisticas(post.id);
  card.dataset.likes = String(stats.likes);
  card.dataset.score = String(stats.score);
  card.dataset.comentarios = String(stats.comentarios);
  card.dataset.criado = String(post.criadoEm?.toMillis?.() || Date.now());
  const cabecalho = document.createElement("div");
  cabecalho.className = "post-cabecalho";
  const avatar = document.createElement("div");
  avatar.className = "post-avatar";
  aplicarAvatar(avatar, post.uid, post.autor || "Usuário");
  const autorArea = document.createElement("div");
  autorArea.className = "post-autor";
  const autorLinha = document.createElement("div");
  autorLinha.className = "post-autor-linha";
  const autor = document.createElement("strong");
  autor.textContent = obterNomePorUid(post.uid, post.autor || "Usuário");
  autorLinha.appendChild(autor);
  if (uidEhAdminPublico(post.uid)) {
    autorLinha.appendChild(criarSeloVerificado());
  }
  const usernameAutor = document.createElement("span");
  usernameAutor.className = "post-username";
  const usernamePost = obterUsernamePorUid(post.uid, "");
  card._assinaturaAutor = [autor.textContent, usernamePost, obterFotoPorUid(post.uid), uidEhAdminPublico(post.uid)];
  usernameAutor.textContent = usernamePost ? `@${usernamePost}` : "";
  const data = document.createElement("span");
  data.className = "post-data";
  data.textContent = tempoRelativo(post.criadoEm);
  data.title = formatarData(post.criadoEm);
  const meta = document.createElement("div");
  meta.className = "post-meta";
  meta.append(usernameAutor, data);
  autorArea.append(autorLinha, meta);
  cabecalho.append(avatar, autorArea);
  publicProfileTrigger(avatar, post.uid);
  publicProfileTrigger(autor, post.uid);
  publicProfileTrigger(usernameAutor, post.uid);

  const postMenuWrap = document.createElement("div");
  postMenuWrap.className = "post-menu-wrap";
  const postMenuBotao = document.createElement("button");
  postMenuBotao.type = "button";
  postMenuBotao.className = "post-menu-botao";
  postMenuBotao.append(iconeFeed("more"));
  postMenuBotao.setAttribute("aria-label", "Opções da publicação");
  postMenuBotao.setAttribute("aria-expanded", "false");
  const postMenu = document.createElement("div");
  postMenu.className = "post-menu";
  postMenu.hidden = true;
  postMenuBotao.addEventListener("click", event => {
    event.stopPropagation();
    document.querySelectorAll(".post-menu").forEach(outro => {
      if (outro !== postMenu) {
        outro.hidden = true;
        outro.parentElement
          ?.querySelector(".post-menu-botao")
          ?.setAttribute("aria-expanded", "false");
      }
    });
    const abrir = postMenu.hidden;
    postMenu.hidden = !abrir;
    postMenuBotao.setAttribute("aria-expanded", String(abrir));
  });
  postMenu.addEventListener("click", event => event.stopPropagation());
  const usuarioPostAtual = auth.currentUser;
  const ehDonoPost = Boolean(
    usuarioPostAtual?.uid &&
    post.uid &&
    usuarioPostAtual.uid === post.uid
  );
  const ehAdminPost = usuarioEhAdmin(usuarioPostAtual);
  if (ehDonoPost || ehAdminPost) {
    const excluirPost = document.createElement("button");
    excluirPost.type = "button";
    excluirPost.className = "post-menu-item post-menu-excluir";
    excluirPost.textContent = "Excluir";
    excluirPost.addEventListener("click", async () => {
      postMenu.hidden = true;
      postMenuBotao.setAttribute("aria-expanded", "false");
      const textoConfirmacao = ehAdminPost && !ehDonoPost
        ? "Excluir esta publicação como administrador?"
        : "Excluir sua publicação?";
      if (!window.confirm(textoConfirmacao)) return;
      try {
        await deleteDoc(doc(db, "posts", post.id));
        mostrarMensagem("Publicação excluída.");
      } catch (erro) {
        console.error("Erro ao excluir publicação:", erro);
        mostrarMensagem(
          `Não foi possível excluir (${erro.code || "erro"}).`,
          "erro",
          8000
        );
      }
    });
    postMenu.appendChild(excluirPost);
  } else {
    const denunciarPost = document.createElement("button");
    denunciarPost.type = "button";
    denunciarPost.className = "post-menu-item post-menu-denunciar";
    denunciarPost.textContent = "Denunciar";
    denunciarPost.addEventListener("click", async () => {
      postMenu.hidden = true;
      postMenuBotao.setAttribute("aria-expanded", "false");
      if (!auth.currentUser) {
        abrirJanelaAuth("login", "Faça login para denunciar uma publicação.");
        return;
      }
      try {
        const usuario = auth.currentUser;
        await setDoc(
          doc(db, "posts", post.id, "denuncias", usuario.uid),
          {
            uid: usuario.uid,
            postId: post.id,
            criadoEm: serverTimestamp()
          }
        );
        mostrarMensagem("Publicação denunciada.");
      } catch (erro) {
        console.error("Erro ao denunciar publicação:", erro);
        mostrarMensagem(
          `Não foi possível denunciar (${erro.code || "erro"}).`,
          "erro",
          8000
        );
      }
    });
    postMenu.appendChild(denunciarPost);
  }
  postMenuWrap.append(postMenuBotao, postMenu);
  cabecalho.appendChild(postMenuWrap);
  const titulo = document.createElement("h4");
  renderMencoes(titulo, post.titulo || "Sem título");
  const texto = document.createElement("div");
  texto.className = "post-texto";
  renderMencoes(texto, post.texto || "");
  const legenda = document.createElement("div");
  legenda.className = "ig-feed-caption";
  legenda.append(titulo, texto);
  card.append(cabecalho);
  if (!post.imagem) card.appendChild(legenda);
  if ((post.texto || "").length > 320 || (post.texto || "").split("\n").length > 6) {
    texto.classList.add("post-texto-recolhido");
    const expandir = document.createElement("button");
    expandir.type = "button";
    expandir.className = "post-ler-mais";
    expandir.textContent = "Ler mais";
    expandir.setAttribute("aria-expanded", "false");
    expandir.addEventListener("click", () => {
      const recolhido = texto.classList.toggle("post-texto-recolhido");
      expandir.textContent = recolhido ? "Ler mais" : "Ver menos";
      expandir.setAttribute("aria-expanded", String(!recolhido));
    });
    legenda.appendChild(expandir);
  }
  if (post.imagem) card.appendChild(criarGaleriaPost(post, card));

  const acoes = document.createElement("div");
  acoes.className = "post-acoes";
  const votacao = criarControleVotacao();
  const btnComentar = document.createElement("button");
  btnComentar.type = "button";
  btnComentar.className = "btn-comentar";
  btnComentar.setAttribute("aria-expanded", "false");
  const iconeComentario = iconeFeed("comment");
  btnComentar.setAttribute("aria-label", "Abrir comentários");
  btnComentar.setAttribute("aria-haspopup", "dialog");
  const textoComentario = document.createElement("span");
  textoComentario.textContent = "Comentários";
  textoComentario.className = "ig-feed-sr-only";
  const contadorComentarios = document.createElement("span");
  contadorComentarios.className = "comentarios-contador";
  contadorComentarios.textContent = String(stats.comentarios);
  btnComentar.append(iconeComentario, textoComentario, contadorComentarios);
  const compartilhar = document.createElement("button");
  compartilhar.type = "button";
  compartilhar.className = "post-acao-icone post-compartilhar";
  compartilhar.setAttribute("aria-label", "Compartilhar publicação");
  compartilhar.title = "Compartilhar";
  compartilhar.append(iconeFeed("send"));
  compartilhar.addEventListener("click", () => { if(!window.ivSharePostMenu?.(post)) compartilharPost(post); });
  const salvar = document.createElement("button");
  salvar.type = "button";
  salvar.className = "post-acao-icone post-salvar";
  salvar.title = "Salvar neste dispositivo";
  salvar.append(iconeFeed("bookmark"));
  salvar.addEventListener("click", () => {
    const salvos = lerSalvos();
    if (salvos.has(post.id)) salvos.delete(post.id); else salvos.add(post.id);
    try { localStorage.setItem(chaveSalvos(), JSON.stringify([...salvos])); atualizarFiltrosFeed(); }
    catch { mostrarMensagem("Não foi possível salvar neste navegador.", "aviso"); }
  });
  // O voto negativo continua disponível, sem ocupar a barra principal.
  votacao.baixo.classList.add("ig-feed-dislike");
  const rotuloDescurtir = document.createElement("span");
  rotuloDescurtir.textContent = "Não gostei";
  rotuloDescurtir.className = "ig-feed-dislike-label";
  votacao.baixo.insertBefore(rotuloDescurtir, votacao.contadorDislikes);
  postMenu.prepend(votacao.baixo);
  votacao.baixo.addEventListener("click", () => {
    postMenu.hidden = true;
    postMenuBotao.setAttribute("aria-expanded", "false");
  });
  acoes.append(votacao.cima, btnComentar, compartilhar, salvar);
  const curtidas = document.createElement("p");
  curtidas.className = "ig-feed-likes";
  curtidas.textContent = `${stats.likes} ${stats.likes === 1 ? "curtida" : "curtidas"}`;
  votacao.resumoCurtidas = curtidas;
  const verComentarios = document.createElement("button");
  verComentarios.type = "button";
  verComentarios.className = "ig-feed-view-comments";
  verComentarios.textContent = stats.comentarios ? `Ver ${stats.comentarios === 1 ? "1 comentário" : `todos os ${stats.comentarios} comentários`}` : "Adicionar um comentário…";
  verComentarios.addEventListener("click", () => btnComentar.click());
  card.append(acoes, curtidas);
  if (post.imagem) card.appendChild(legenda);
  card.appendChild(verComentarios);
  votacao.cima.addEventListener("click", () => registrarReacao(post.id, "like", card));
  votacao.baixo.addEventListener("click", () => registrarReacao(post.id, "dislike", card));
  observarReacoes(post.id, card, votacao);
  observarContagemComentarios(post.id, card, contadorComentarios);
  const areaComentarios = document.createElement("dialog");
  areaComentarios.className = "area-comentarios dialog-comentarios";
  areaComentarios.setAttribute("aria-label", "Comentários da publicação");
  const topo = document.createElement("header");
  topo.className = "dialog-comentarios-topo";
  const cabecalhoComentarios = document.createElement("div");
  const tituloComentarios = document.createElement("h3");
  tituloComentarios.textContent = "Comentários";
  const subtitulo = document.createElement("p");
  subtitulo.textContent = post.titulo || "Publicação";
  cabecalhoComentarios.append(tituloComentarios, subtitulo);
  const fechar = document.createElement("button");
  fechar.type = "button";
  fechar.className = "post-acao-icone";
  fechar.setAttribute("aria-label", "Fechar comentários");
  fechar.append(iconeFeed("close"));
  fechar.addEventListener("click", () => areaComentarios.close());
  fechar.classList.add("comentarios-fechar");
  fechar.autofocus = true;
  const simboloComentarios = document.createElement("span");
  simboloComentarios.className = "comentarios-header-icon";
  simboloComentarios.append(iconeFeed("comment"));
  topo.append(simboloComentarios, cabecalhoComentarios, fechar);
  const puxador = document.createElement("div");
  puxador.className = "comentarios-puxador";
  puxador.setAttribute("aria-hidden", "true");
  const ordem = document.createElement("select");
  ordem.className = "comentarios-ordem";
  ordem.setAttribute("aria-label", "Ordenar comentários");
  for (const [valor, rotulo] of [["recentes", "Mais recentes"], ["curtidos", "Mais curtidos"], ["antigos", "Mais antigos"]]) {
    const opcao = document.createElement("option"); opcao.value = valor; opcao.textContent = rotulo; ordem.append(opcao);
  }
  const lista = document.createElement("div");
  lista.className = "lista-comentarios";
  lista.dataset.ordem = "recentes";
  ordem.addEventListener("change", () => { lista.dataset.ordem = ordem.value; ordenarComentariosVisiveis(lista); });
  const ferramentas = document.createElement("div");
  ferramentas.className = "comentarios-ferramentas";
  ferramentas.hidden = true;
  ferramentas.append(ordem);
  lista.setAttribute("aria-live", "polite");
  areaComentarios.append(puxador, topo, ferramentas, lista);
  btnComentar.addEventListener("click", async () => {
    if (areaComentarios.open) return;
    fecharComentariosAtivos();
    areaComentarios.showModal();
    dialogComentarios = areaComentarios;
    ajustarViewportComentarios();
    document.body.classList.add("comentarios-dialog-aberto");
    btnComentar.setAttribute("aria-expanded", "true");
    comentariosAbertos.set(post.id, lista);
    ivCommentSyncDialog(areaComentarios);
    await carregarComentarios(post.id, lista);
  });
  areaComentarios.addEventListener("close", () => {
    if (areaComentarios.open) return;
    btnComentar.setAttribute("aria-expanded", "false");
    if (comentariosAbertos.get(post.id) === lista) {
      comentariosAbertos.delete(post.id);
      carregamentosComentarios.delete(post.id);
      limparListenersCurtidasDoPost(post.id);
    }
    if (dialogComentarios === areaComentarios) { dialogComentarios = null; document.body.classList.remove("comentarios-dialog-aberto"); reordenarCards(); }
  });
  areaComentarios.addEventListener("click", event => {
    if (event.target !== areaComentarios) return;
    const r = areaComentarios.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) areaComentarios.close();
  });
  if (auth.currentUser) {
    const formulario = document.createElement("form");
    formulario.className = "form-comentario";
    formulario.dataset.ivCommentComposer = "true";
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 500;
    input.placeholder = "Escreva um comentário...";
    input.required = true;
    const botao = document.createElement("button");
    botao.type = "submit";
    botao.append(iconeFeed("send"));
    botao.setAttribute("aria-label", "Enviar comentário");
    input.setAttribute("aria-label", "Escreva um comentário");
    const avatarAtual = document.createElement("div");
    avatarAtual.className = "comentarios-composer-avatar";
    avatarAtual.setAttribute("aria-hidden", "true");
    aplicarAvatar(avatarAtual, auth.currentUser.uid, obterNomePerfilAtual());
    const campo = document.createElement("div");
    campo.className = "comentarios-composer-campo";
    campo.append(input, botao);
    formulario.append(avatarAtual, campo);
    const atualizarEnvio = () => {
      botao.classList.toggle("sem-texto", !input.value.trim());
    };
    input.addEventListener("input", atualizarEnvio);
    atualizarEnvio();
    const sugestoes = instalarMencoes(input);
    sugestoes.dataset.ivCommentSuggestions = "true";
    areaComentarios.appendChild(sugestoes);
    formulario.addEventListener("submit", async event => {
      event.preventDefault();
      if (botao.disabled || !usuarioPodeInteragir() || !ivCommentAccess(post.uid).allowed) return;
      const comentario = input.value.trim();
      if (!comentario) return;
      botao.disabled = true;
      try {
        const usuario = auth.currentUser;
        await ivCommentVerify(post.uid, usuario.uid);
        const comentarioRef = await criarComMencoes(
          collection(db, "posts", post.id, "comentarios"),
          {
            uid: usuario.uid,
            autor: obterNomePerfilAtual(),
            texto: comentario,
            criadoEm: serverTimestamp()
          }, { tipo: "comentario", postId: post.id }
        );
        input.value = "";
        atualizarEnvio();
        await criarNotificacao({
          destinatarioUid: post.uid || "",
          tipo: "comentario_post",
          postId: post.id,
          comentarioId: comentarioRef.id,
          eventoId: idNotificacao(
            "comentario-post",
            post.id,
            comentarioRef.id
          )
        }).catch(erro => console.warn("Notificação de comentário:", erro));
        await carregarComentarios(post.id, lista);
      } catch (erro) {
        console.error("Erro ao comentar:", erro);
        mostrarMensagem(erro.code ? `Não foi possível comentar (${erro.code}).` : (erro.message || "Não foi possível comentar."), "erro", 8000);
      } finally { botao.disabled = false; }
    });
    areaComentarios.appendChild(formulario);
    const avisoPrivacidade = document.createElement("p");
    avisoPrivacidade.className = "comentario-bloqueado iv-comment-notice";
    avisoPrivacidade.dataset.ivCommentNotice = "true";
    avisoPrivacidade.setAttribute("role", "status");
    avisoPrivacidade.hidden = true;
    areaComentarios.appendChild(avisoPrivacidade);
  } else {
    const aviso = document.createElement("p");
    aviso.className = "comentario-bloqueado";
    aviso.textContent = "Entre na sua conta para participar da conversa.";
    const entrar = document.createElement("button");
    entrar.type = "button";
    entrar.className = "comentarios-entrar";
    entrar.textContent = "Entrar";
    entrar.addEventListener("click", () => { areaComentarios.close(); abrirJanelaAuth("login"); });
    aviso.append(entrar);
    areaComentarios.appendChild(aviso);
  }
  areaComentarios.dataset.ivCommentOwner = post.uid || "";
  card.appendChild(areaComentarios);
  ivCommentSyncDialog(areaComentarios);
  return card;
}
// --- Votação e contagem de comentários ---
function criarControleVotacao() {
  const container = document.createElement("div");
  container.className = "controle-votos";
  container.setAttribute("aria-label", "Votação da publicação");
  const cima = document.createElement("button");
  cima.type = "button";
  cima.className = "botao-voto voto-cima";
  cima.setAttribute("aria-label", "Curtir publicação");
  cima.setAttribute("aria-pressed", "false");
  const setaCima = document.createElement("span");
  setaCima.className = "icone-voto";
  setaCima.append(iconeFeed("heart"));
  const contadorLikes = document.createElement("span");
  contadorLikes.className = "contador-voto contador-like";
  contadorLikes.textContent = "0";
  cima.append(setaCima, contadorLikes);
  const separador = document.createElement("span");
  separador.className = "separador-votos";
  separador.setAttribute("aria-hidden", "true");
  const baixo = document.createElement("button");
  baixo.type = "button";
  baixo.className = "botao-voto voto-baixo";
  baixo.setAttribute("aria-label", "Não gostei da publicação");
  baixo.setAttribute("aria-pressed", "false");
  const setaBaixo = document.createElement("span");
  setaBaixo.className = "icone-voto";
  setaBaixo.append(iconeFeed("dislike"));
  const contadorDislikes = document.createElement("span");
  contadorDislikes.className = "contador-voto contador-dislike";
  contadorDislikes.textContent = "0";
  baixo.append(setaBaixo, contadorDislikes);
  container.append(cima, separador, baixo);
  return { container, cima, baixo, contadorLikes, contadorDislikes };
}
function observarReacoes(postId, card, votacao) {
  const ref = collection(db, "posts", postId, "reacoes");
  const unsubscribe = onSnapshot(ref, snapshot => {
    let likes = 0;
    let dislikes = 0;
    let minhaReacao = "";
    const uid = auth.currentUser?.uid;
    snapshot.forEach(item => {
      const reacao = item.data();
      if (reacao.tipo === "like") likes++;
      if (reacao.tipo === "dislike") dislikes++;
      if (uid && item.id === uid) minhaReacao = reacao.tipo;
    });
    const score = likes - dislikes;
    const stats = obterEstatisticas(postId);
    stats.likes = likes; stats.publicLikesReady = true;
    stats.dislikes = dislikes;
    stats.score = score;
    votacao.contadorLikes.textContent = String(likes);
    votacao.contadorDislikes.textContent = String(dislikes);
    if (votacao.resumoCurtidas) votacao.resumoCurtidas.textContent = `${likes} ${likes === 1 ? "curtida" : "curtidas"}`;
    votacao.cima.title = minhaReacao === "like" ? "Descurtir" : "Curtir";
    votacao.cima.setAttribute("aria-label", minhaReacao === "like" ? "Descurtir publicação" : "Curtir publicação");
    const rotulo = votacao.baixo.querySelector(".ig-feed-dislike-label");
    if (rotulo) rotulo.textContent = minhaReacao === "dislike" ? "Remover voto negativo" : "Não gostei";
    votacao.baixo.title = `${dislikes} voto(s) negativo(s)`;
    card.dataset.likes = String(likes);
    card.dataset.score = String(score);
    card.dataset.minhaReacao = minhaReacao;
    votacao.cima.classList.toggle("ativo", minhaReacao === "like");
    votacao.baixo.classList.toggle("ativo", minhaReacao === "dislike");
    votacao.cima.setAttribute("aria-pressed", String(minhaReacao === "like"));
    votacao.baixo.setAttribute("aria-pressed", String(minhaReacao === "dislike"));
    agendarReordenacao();
  }, erro => console.error("Erro ao carregar reações:", erro));
  unsubscribeReacoes.set(postId, unsubscribe);
}
function aplicarContagemComentarios(postId, card, contador) {
  const principais = comentariosPrincipaisPorPost.get(postId) || 0;
  let respostas = 0;
  const prefixo = `${postId}:`;
  respostasPorComentario.forEach((quantidade, chave) => {
    if (chave.startsWith(prefixo)) respostas += quantidade;
  });
  const total = principais + respostas;
  const stats = obterEstatisticas(postId);
  stats.comentarios = total;
  contador.textContent = String(total);
  contador.title = `${total} comentário(s), incluindo respostas`;
  const verComentarios = card.querySelector(".ig-feed-view-comments");
  if (verComentarios) verComentarios.textContent = total ? `Ver ${total === 1 ? "1 comentário" : `todos os ${total} comentários`}` : "Adicionar um comentário…";
  card.dataset.comentarios = String(total);
  agendarReordenacao();
}
async function recontarRespostasPost(postId, comentariosDocs, versao, card, contador) {
  let publicCountOk = true;
  obterEstatisticas(postId).publicCommentsReady = false;
  for (let indice = 0; indice < comentariosDocs.length; indice++) {
    if (versaoContagemComentarios.get(postId) !== versao) return;
    const comentarioId = comentariosDocs[indice].id;
    const chave = chaveResposta(postId, comentarioId);
    try {
      const snapshot = await getDocs(
        collection(
          db,
          "posts",
          postId,
          "comentarios",
          comentarioId,
          "respostas"
        )
      );
      if (versaoContagemComentarios.get(postId) !== versao) return;
      respostasPorComentario.set(chave, snapshot.size);
    } catch (erro) {
      publicCountOk = false;
      console.error("Erro ao contar respostas:", erro);
      if (versaoContagemComentarios.get(postId) !== versao) return;
      respostasPorComentario.set(chave, 0);
    }

    if (indice % 3 === 2) {
      await proximoFrame();
    }
  }
  if (versaoContagemComentarios.get(postId) === versao) {
    aplicarContagemComentarios(postId, card, contador);
    obterEstatisticas(postId).publicCommentsReady = publicCountOk;
  }
}
function atualizarContagemComentariosPost(postId) {
  const card = document.getElementById(`post-${postId}`);
  const contador = card?.querySelector(".comentarios-contador");
  if (!card || !contador) return;
  const versao = Symbol("contagem");
  versaoContagemComentarios.set(postId, versao);
  executarQuandoLivre(async () => {
    try {
      const comentariosSnapshot = await getDocs(
        collection(db, "posts", postId, "comentarios")
      );
      if (versaoContagemComentarios.get(postId) !== versao) return;
      comentariosPrincipaisPorPost.set(postId, comentariosSnapshot.size);
      const idsAtuais = new Set(
        comentariosSnapshot.docs.map(item => chaveResposta(postId, item.id))
      );
      [...respostasPorComentario.keys()].forEach(chave => {
        if (chave.startsWith(`${postId}:`) && !idsAtuais.has(chave)) {
          respostasPorComentario.delete(chave);
        }
      });
      aplicarContagemComentarios(postId, card, contador);
      await recontarRespostasPost(
        postId,
        comentariosSnapshot.docs,
        versao,
        card,
        contador
      );
    } catch (erro) {
      console.error("Erro ao atualizar contagem de comentários:", erro);
    }
  });
}
function observarContagemComentarios(postId, card, contador) {
  const comentariosRef = collection(db, "posts", postId, "comentarios");
  const unsubscribe = onSnapshot(
    comentariosRef,
    snapshot => {
      const versao = Symbol("contagem");
      versaoContagemComentarios.set(postId, versao);
      comentariosPrincipaisPorPost.set(postId, snapshot.size);
      const idsAtuais = new Set(
        snapshot.docs.map(item => chaveResposta(postId, item.id))
      );
      [...respostasPorComentario.keys()].forEach(chave => {
        if (chave.startsWith(`${postId}:`) && !idsAtuais.has(chave)) {
          respostasPorComentario.delete(chave);
        }
      });

      aplicarContagemComentarios(postId, card, contador);

      executarQuandoLivre(() => {
        recontarRespostasPost(
          postId,
          snapshot.docs,
          versao,
          card,
          contador
        );
      });
    },
    erro => console.error("Erro ao contar comentários:", erro)
  );
  unsubscribeContagemComentarios.set(postId, unsubscribe);
}
async function registrarReacao(postId, tipo, card, somenteCurtir = false) {
  if (card.dataset.votoPendente || !usuarioPodeInteragir()) return;
  if (somenteCurtir && tipo === "like" && card.dataset.minhaReacao === "like") return;
  card.dataset.votoPendente = "true";
  const usuario = auth.currentUser;
  const ref = doc(db, "posts", postId, "reacoes", usuario.uid);
  const atual = card.dataset.minhaReacao || "";
  const donoPostUid = card.dataset.postUid || "";
  const notifId = idNotificacao(
    "curtida-post",
    postId,
    usuario.uid
  );
  try {
    if (atual === tipo) {
      await deleteDoc(ref);
      if (tipo === "like") {
        await removerNotificacao(donoPostUid, notifId);
      }
      return;
    }
    await setDoc(ref, {
      uid: usuario.uid,
      tipo,
      criadoEm: serverTimestamp()
    });
    if (tipo === "like") {
      await criarNotificacao({
        destinatarioUid: donoPostUid,
        tipo: "curtida_post",
        postId,
        eventoId: notifId
      });
    } else if (atual === "like") {
      await removerNotificacao(donoPostUid, notifId);
    }
  } catch (erro) {
    console.error("Erro na reação:", erro);
    mostrarMensagem(
      `Não foi possível registrar seu voto (${erro.code || "erro"}).`,
      "erro",
      8000
    );
  } finally { delete card.dataset.votoPendente; }
}
// --- Comentários, respostas e moderação ---
let menuComentarioAberto = null;
document.addEventListener("click", () => {
  document.querySelectorAll(".post-menu").forEach(menu => {
    menu.hidden = true;
    menu.parentElement
      ?.querySelector(".post-menu-botao")
      ?.setAttribute("aria-expanded", "false");
  });
  if (!menuComentarioAberto) return;
  menuComentarioAberto.hidden = true;
  const botao = menuComentarioAberto.parentElement?.querySelector(".comentario-menu-botao");
  botao?.setAttribute("aria-expanded", "false");
  menuComentarioAberto = null;
});
function configurarMenuComentario(menu, botao) {
  botao.addEventListener("click", event => {
    event.stopPropagation();
    if (menuComentarioAberto && menuComentarioAberto !== menu) {
      menuComentarioAberto.hidden = true;
      menuComentarioAberto.parentElement
        ?.querySelector(".comentario-menu-botao")
        ?.setAttribute("aria-expanded", "false");
    }
    const abrir = menu.hidden;
    menu.hidden = !abrir;
    botao.setAttribute("aria-expanded", String(abrir));
    menuComentarioAberto = abrir ? menu : null;
  });
  menu.addEventListener("click", event => event.stopPropagation());
}
function criarMenuResposta(postId, comentarioId, respostaId, respostaUid, recarregar) {
  const usuarioAtual = auth.currentUser;
  const ehAdminAtual = usuarioEhAdmin(usuarioAtual);
  const ehDono = Boolean(
    usuarioAtual?.uid &&
    respostaUid &&
    String(usuarioAtual.uid) === String(respostaUid)
  );
  const wrap = document.createElement("div");
  wrap.className = "comentario-menu-wrap resposta-menu-wrap";
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "comentario-menu-botao";
  botao.textContent = "•••";
  botao.setAttribute("aria-label", "Opções da resposta");
  botao.setAttribute("aria-expanded", "false");
  const menu = document.createElement("div");
  menu.className = "comentario-menu";
  menu.hidden = true;
  configurarMenuComentario(menu, botao);
  if (ehAdminAtual || ehDono) {
    const excluir = document.createElement("button");
    excluir.type = "button";
    excluir.className = "comentario-menu-item comentario-menu-excluir";
    excluir.textContent = "Excluir";
    excluir.addEventListener("click", async () => {
      menu.hidden = true;
      menuComentarioAberto = null;
      botao.setAttribute("aria-expanded", "false");
      if (!window.confirm("Excluir esta resposta?")) return;
      try {
        await deleteDoc(
          doc(
            db,
            "posts",
            postId,
            "comentarios",
            comentarioId,
            "respostas",
            respostaId
          )
        );
        await recarregar();
        atualizarContagemComentariosPost(postId);
        mostrarMensagem("Resposta excluída.");
      } catch (erro) {
        console.error("Erro ao excluir resposta:", erro);
        mostrarMensagem(
          `Não foi possível excluir (${erro.code || "erro"}).`,
          "erro",
          8000
        );
      }
    });
    menu.appendChild(excluir);
  } else {
    const denunciar = document.createElement("button");
    denunciar.type = "button";
    denunciar.className = "comentario-menu-item comentario-menu-denunciar";
    denunciar.textContent = "Denunciar";
    denunciar.addEventListener("click", async () => {
      menu.hidden = true;
      menuComentarioAberto = null;
      botao.setAttribute("aria-expanded", "false");
      if (!auth.currentUser) {
        abrirJanelaAuth("login", "Faça login para denunciar uma resposta.");
        return;
      }
      try {
        const usuario = auth.currentUser;
        await setDoc(
          doc(
            db,
            "posts",
            postId,
            "comentarios",
            comentarioId,
            "respostas",
            respostaId,
            "denuncias",
            usuario.uid
          ),
          {
            uid: usuario.uid,
            postId,
            comentarioId,
            respostaId,
            criadoEm: serverTimestamp()
          }
        );
        mostrarMensagem("Resposta denunciada.");
      } catch (erro) {
        console.error("Erro ao denunciar resposta:", erro);
        mostrarMensagem(
          `Não foi possível denunciar (${erro.code || "erro"}).`,
          "erro",
          8000
        );
      }
    });
    menu.appendChild(denunciar);
  }
  wrap.append(botao, menu);
  return wrap;
}
async function carregarRespostasDoComentario(
  postId,
  comentarioId,
  elemento,
  abrirFormularioResposta,
  atualizarBotaoRespostas = () => {}
) {
  const prefixoCurtidas = `${postId}:resposta:${comentarioId}:`;
  for (const [chave, cancelar] of unsubscribeCurtidasItens) if (chave.startsWith(prefixoCurtidas)) { cancelar(); unsubscribeCurtidasItens.delete(chave); }
  elemento.replaceChildren();
  try {
    const resultado = await getDocs(
      collection(
        db,
        "posts",
        postId,
        "comentarios",
        comentarioId,
        "respostas"
      )
    );
    if (!elemento.isConnected || !comentariosAbertos.has(postId)) return;
    respostasPorComentario.set(
      chaveResposta(postId, comentarioId),
      resultado.size
    );
    const respostas = resultado.docs.map(item => ({
      id: item.id,
      ...item.data()
    })).filter(x=>!ivBlocked(x.uid));
    respostas.sort((a, b) => {
      const ta = a.criadoEm?.toMillis?.() || 0;
      const tb = b.criadoEm?.toMillis?.() || 0;
      return ta - tb;
    });
    elemento.hidden = respostas.length === 0;
    respostas.forEach(resposta => {
      const caixa = document.createElement("div");
      caixa.className = "comentario resposta-comentario";
      const avatar = document.createElement("div");
      avatar.className = "comentario-avatar resposta-avatar";
      aplicarAvatar(avatar, resposta.uid, resposta.autor || "Usuário");
      const conteudo = document.createElement("div");
      conteudo.className = "comentario-conteudo";
      const nomeLinha = document.createElement("div");
      nomeLinha.className = "comentario-nome-linha";
      const nome = document.createElement("strong");
      nome.textContent = obterNomePorUid(
        resposta.uid,
        resposta.autor || "Usuário"
      );
      nomeLinha.appendChild(nome);
      publicProfileTrigger(avatar, resposta.uid);
      publicProfileTrigger(nome, resposta.uid);
      if (uidEhAdminPublico(resposta.uid)) {
        nomeLinha.appendChild(criarSeloVerificado());
      }
      const username = document.createElement("div");
      username.className = "comentario-username";
      const handle = obterUsernamePorUid(resposta.uid, "");
      username.textContent = [handle ? `@${handle}` : "", tempoRelativo(resposta.criadoEm)].filter(Boolean).join(" · ");
      username.title = formatarData(resposta.criadoEm);
      const texto = document.createElement("div");
      texto.className = "comentario-texto resposta-texto";
      if (resposta.respondendoA) {
        const mencao = document.createElement("span");
        mencao.className = "resposta-mencao";
        mencao.textContent = `@${resposta.respondendoA} `;
        texto.appendChild(mencao);
      }
      renderMencoes(texto, resposta.texto || "");
      const acoesResposta = document.createElement("div");
      acoesResposta.className =
        "comentario-acoes-inline resposta-acoes-inline";
      const curtidaResposta = criarBotaoCurtirItem();

      const responderResposta = document.createElement("button");
      responderResposta.type = "button";
      responderResposta.className =
        "btn-responder-comentario btn-responder-resposta";
      responderResposta.textContent = "Responder";
      responderResposta.addEventListener("click", () => {
        if (!usuarioPodeInteragir()) return;
        abrirFormularioResposta?.({
          uid: resposta.uid || "",
          handle: obterUsernamePorUid(resposta.uid, ""),
          nome: obterNomePorUid(
            resposta.uid,
            resposta.autor || "Usuário"
          ),
          ehResposta: true,
          respostaAlvoId: resposta.id
        });
      });
      acoesResposta.append(
        curtidaResposta.botao,
        responderResposta
      );
      conteudo.append(
        nomeLinha,
        username,
        texto,
        acoesResposta
      );
      caixa.append(avatar, conteudo);
      const curtidasRespostaRef = collection(
        db,
        "posts",
        postId,
        "comentarios",
        comentarioId,
        "respostas",
        resposta.id,
        "curtidas"
      );
      const chaveCurtidaResposta =
        `${postId}:resposta:${comentarioId}:${resposta.id}`;
      observarCurtidasItem(
        chaveCurtidaResposta,
        curtidasRespostaRef,
        curtidaResposta.botao,
        curtidaResposta.contador
      );
      curtidaResposta.botao.addEventListener("click", () => {
        const usuario = auth.currentUser;
        if (!usuario) {
          usuarioPodeInteragir();
          return;
        }
        alternarCurtidaItem({
          botao: curtidaResposta.botao,
          refCurtida: doc(
            db,
            "posts",
            postId,
            "comentarios",
            comentarioId,
            "respostas",
            resposta.id,
            "curtidas",
            usuario.uid
          ),
          donoUid: resposta.uid || "",
          tipoNotificacao: "curtida_resposta",
          postId,
          comentarioId,
          respostaId: resposta.id,
          notificacaoId: idNotificacao(
            "curtida-resposta",
            postId,
            comentarioId,
            resposta.id,
            usuario.uid
          )
        });
      });
      caixa.appendChild(
        criarMenuResposta(
          postId,
          comentarioId,
          resposta.id,
          resposta.uid,
          () => carregarRespostasDoComentario(
            postId,
            comentarioId,
            elemento,
            abrirFormularioResposta,
            atualizarBotaoRespostas
          )
        )
      );
      elemento.appendChild(caixa);
    });
    atualizarBotaoRespostas(respostas.length);
  } catch (erro) {
    console.error("Erro ao carregar respostas:", erro);
    elemento.hidden = false;
    elemento.textContent = "Erro ao carregar respostas.";
  }
}
function ordenarComentariosVisiveis(lista) {
  if (!lista) return;
  const ordem = lista.dataset.ordem;
  const blocos = [...lista.querySelectorAll(":scope > .comentario-bloco")];
  blocos.sort((a,b) => {
    if (ordem === "curtidos") { const diff = Number(b.dataset.curtidas || 0) - Number(a.dataset.curtidas || 0); if (diff) return diff; }
    return (ordem === "antigos" ? 1 : -1) * (Number(a.dataset.criado) - Number(b.dataset.criado));
  });
  blocos.forEach((bloco, i) => { if (lista.children[i] !== bloco) lista.insertBefore(bloco, lista.children[i] || null); });
}
function exibirEstadoComentarios(elemento, estado, tentarNovamente) {
  const painel = document.createElement("div");
  painel.className = `comentarios-estado comentarios-estado-${estado}`;
  if (estado === "loading") {
    const spinner = document.createElement("span");
    spinner.className = "comentarios-spinner";
    spinner.setAttribute("aria-hidden", "true");
    painel.append(spinner);
  } else {
    const arte = document.createElement("div");
    arte.className = "comentarios-estado-arte";
    arte.setAttribute("aria-hidden", "true");
    arte.innerHTML = `<svg viewBox="0 0 100 80" fill="none"><path d="M56 32c17-9 37 2 37 18 0 8-4 13-7 16l3 9-13-5c-16 5-32-4-32-17" fill="currentColor" opacity=".17"/><path d="M16 55C8 48 6 39 9 30 14 12 31 7 47 9c20 2 31 14 31 29 0 17-15 29-34 29-6 0-11-1-16-3L14 70l3-15Z" fill="currentColor" fill-opacity=".07" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><g fill="currentColor"><circle cx="30" cy="38" r="2.8"/><circle cx="44" cy="38" r="2.8"/><circle cx="58" cy="38" r="2.8"/></g></svg>`;
    painel.append(arte);
  }
  const titulo = document.createElement("strong");
  titulo.textContent = estado === "empty" ? "Nenhum comentário ainda" : estado === "loading" ? "Carregando comentários…" : "Não foi possível carregar";
  painel.append(titulo);
  if (estado !== "loading") {
    const detalhe = document.createElement("p");
    detalhe.textContent = estado === "empty" ? (elemento.closest(".dialog-comentarios")?.dataset.ivCommentAllowed === "false" ? "Não há comentários para exibir." : "Seja o primeiro a comentar esta publicação.") : "Confira sua conexão e tente novamente.";
    painel.append(detalhe);
  }
  if (tentarNovamente) {
    const botao = document.createElement("button"); botao.type = "button"; botao.textContent = "Tentar novamente";
    botao.addEventListener("click", tentarNovamente); painel.append(botao);
  }
  elemento.replaceChildren(painel);
}
async function carregarComentarios(postId, elemento) {
  if (!elemento.isConnected || !comentariosAbertos.has(postId)) return;
  const dialog = elemento.closest(".dialog-comentarios");
  ivCommentSyncDialog(dialog);
  const versao = Symbol("comentarios");
  carregamentosComentarios.set(postId, versao);
  limparListenersCurtidasDoPost(postId);
  const ferramentas = elemento.closest(".dialog-comentarios")?.querySelector(".comentarios-ferramentas");
  if (ferramentas) ferramentas.hidden = true;
  exibirEstadoComentarios(elemento, "loading");
  try {
    const resultado = await getDocs(
      collection(db, "posts", postId, "comentarios")
    );
    if (!elemento.isConnected || carregamentosComentarios.get(postId) !== versao) return;
    const itens = resultado.docs.map(item => ({
      ref: item,
      dados: item.data()
    })).filter(x=>!ivBlocked(x.dados.uid));
    itens.sort((a, b) => {
      const ta = a.dados.criadoEm?.toMillis?.() || 0;
      const tb = b.dados.criadoEm?.toMillis?.() || 0;
      return ta - tb;
    });
    elemento.replaceChildren();
    if (itens.length === 0) {
      exibirEstadoComentarios(elemento, "empty");
      return;
    }
    if (ferramentas) ferramentas.hidden = false;
    const usuarioAtual = auth.currentUser;
    const ehAdminAtual = usuarioEhAdmin(usuarioAtual);
    const uidAtual = String(usuarioAtual?.uid || "");
    itens.forEach(({ ref: item, dados: comentario }) => {
      const bloco = document.createElement("div");
      bloco.className = "comentario-bloco";
      bloco.dataset.criado = String(comentario.criadoEm?.toMillis?.() || 0);
      const caixa = document.createElement("div");
      caixa.className = "comentario comentario-principal";
      const avatar = document.createElement("div");
      avatar.className = "comentario-avatar";
      aplicarAvatar(avatar, comentario.uid, comentario.autor || "Usuário");
      const conteudo = document.createElement("div");
      conteudo.className = "comentario-conteudo";
      const nomeLinha = document.createElement("div");
      nomeLinha.className = "comentario-nome-linha";
      const nome = document.createElement("strong");
      nome.textContent = obterNomePorUid(
        comentario.uid,
        comentario.autor || "Usuário"
      );
      nomeLinha.appendChild(nome);
      publicProfileTrigger(avatar, comentario.uid);
      publicProfileTrigger(nome, comentario.uid);
      if (uidEhAdminPublico(comentario.uid)) {
        nomeLinha.appendChild(criarSeloVerificado());
      }
      const username = document.createElement("div");
      username.className = "comentario-username";
      const handleComentario = obterUsernamePorUid(comentario.uid, "");
      username.textContent = [handleComentario ? `@${handleComentario}` : "", tempoRelativo(comentario.criadoEm)].filter(Boolean).join(" · ");
      username.title = formatarData(comentario.criadoEm);
      const corpo = document.createElement("div");
      corpo.className = "comentario-texto";
      renderMencoes(corpo, comentario.texto || "");
      const acoesComentario = document.createElement("div");
      acoesComentario.className = "comentario-acoes-inline";
      const curtidaComentario = criarBotaoCurtirItem();
      const responder = document.createElement("button");
      responder.type = "button";
      responder.className = "btn-responder-comentario";
      responder.textContent = "Responder";
      acoesComentario.append(
        curtidaComentario.botao,
        responder
      );
      conteudo.append(
        nomeLinha,
        username,
        corpo,
        acoesComentario
      );
      caixa.append(avatar, conteudo);
      const curtidasComentarioRef = collection(
        db,
        "posts",
        postId,
        "comentarios",
        item.id,
        "curtidas"
      );
      const chaveCurtidaComentario = `${postId}:comentario:${item.id}`;
      observarCurtidasItem(
        chaveCurtidaComentario,
        curtidasComentarioRef,
        curtidaComentario.botao,
        curtidaComentario.contador
      );
      curtidaComentario.botao.addEventListener("click", () => {
        const usuario = auth.currentUser;
        if (!usuario) {
          usuarioPodeInteragir();
          return;
        }
        alternarCurtidaItem({
          botao: curtidaComentario.botao,
          refCurtida: doc(
            db,
            "posts",
            postId,
            "comentarios",
            item.id,
            "curtidas",
            usuario.uid
          ),
          donoUid: comentario.uid || "",
          tipoNotificacao: "curtida_comentario",
          postId,
          comentarioId: item.id,
          notificacaoId: idNotificacao(
            "curtida-comentario",
            postId,
            item.id,
            usuario.uid
          )
        });
      });
      const uidComentario = String(comentario.uid || "");
      const ehDono = Boolean(
        uidAtual &&
        uidComentario &&
        uidAtual === uidComentario
      );
      const menuWrap = document.createElement("div");
      menuWrap.className = "comentario-menu-wrap";
      const menuBotao = document.createElement("button");
      menuBotao.type = "button";
      menuBotao.className = "comentario-menu-botao";
      menuBotao.textContent = "•••";
      menuBotao.setAttribute("aria-label", "Opções do comentário");
      menuBotao.setAttribute("aria-expanded", "false");
      const menu = document.createElement("div");
      menu.className = "comentario-menu";
      menu.hidden = true;
      configurarMenuComentario(menu, menuBotao);
      if (ehAdminAtual || ehDono) {
        const excluir = document.createElement("button");
        excluir.type = "button";
        excluir.className = "comentario-menu-item comentario-menu-excluir";
        excluir.textContent = "Excluir";
        excluir.addEventListener("click", async () => {
          menu.hidden = true;
          menuComentarioAberto = null;
          menuBotao.setAttribute("aria-expanded", "false");
          if (!window.confirm("Excluir este comentário?")) return;
          try {
            await deleteDoc(
              doc(db, "posts", postId, "comentarios", item.id)
            );
            await carregarComentarios(postId, elemento);
            mostrarMensagem("Comentário excluído.");
          } catch (erro) {
            console.error("Erro ao excluir comentário:", erro);
            mostrarMensagem(
              `Não foi possível excluir (${erro.code || "erro"}).`,
              "erro",
              8000
            );
          }
        });
        menu.appendChild(excluir);
      } else {
        const denunciar = document.createElement("button");
        denunciar.type = "button";
        denunciar.className = "comentario-menu-item comentario-menu-denunciar";
        denunciar.textContent = "Denunciar";
        denunciar.addEventListener("click", async () => {
          menu.hidden = true;
          menuComentarioAberto = null;
          menuBotao.setAttribute("aria-expanded", "false");
          if (!auth.currentUser) {
            fecharComentariosAtivos();
            abrirJanelaAuth("login", "Faça login para denunciar um comentário.");
            return;
          }
          try {
            const usuario = auth.currentUser;
            await setDoc(
              doc(
                db,
                "posts",
                postId,
                "comentarios",
                item.id,
                "denuncias",
                usuario.uid
              ),
              {
                uid: usuario.uid,
                postId,
                comentarioId: item.id,
                criadoEm: serverTimestamp()
              }
            );
            mostrarMensagem("Comentário denunciado.");
          } catch (erro) {
            console.error("Erro ao denunciar comentário:", erro);
            mostrarMensagem(
              `Não foi possível denunciar (${erro.code || "erro"}).`,
              "erro",
              8000
            );
          }
        });
        menu.appendChild(denunciar);
      }
      menuWrap.append(menuBotao, menu);
      caixa.appendChild(menuWrap);
      const formResposta = document.createElement("form");
      formResposta.className = "form-resposta-comentario";
      formResposta.hidden = true;
      const alvo = document.createElement("div");
      alvo.className = "resposta-alvo";
      alvo.textContent = handleComentario
        ? `Respondendo a @${handleComentario}`
        : `Respondendo a ${comentario.autor || "Usuário"}`;
      const linhaResposta = document.createElement("div");
      linhaResposta.className = "resposta-linha";
      const inputResposta = document.createElement("input");
      inputResposta.type = "text";
      inputResposta.maxLength = 500;
      inputResposta.placeholder = "Escreva sua resposta";
      inputResposta.required = true;
      const enviar = document.createElement("button");
      enviar.type = "submit";
      enviar.setAttribute("aria-label", "Enviar resposta");
      enviar.append(iconeFeed("send"));
      const cancelar = document.createElement("button");
      cancelar.type = "button";
      cancelar.className = "btn-cancelar-resposta";
      cancelar.setAttribute("aria-label", "Cancelar resposta");
      cancelar.append(iconeFeed("close"));
      linhaResposta.append(inputResposta, enviar, cancelar);
      formResposta.append(alvo, linhaResposta, instalarMencoes(inputResposta));
      let alvoRespostaUid = comentario.uid || "";
      let alvoRespostaHandle = handleComentario || "";
      let alvoRespostaNome = obterNomePorUid(
        comentario.uid,
        comentario.autor || "Usuário"
      );
      let alvoEhResposta = false;
      let alvoRespostaId = "";
      function abrirFormularioResposta({
        uid = "",
        handle = "",
        nome = "Usuário",
        ehResposta = false,
        respostaAlvoId = ""
      } = {}) {
        if (!usuarioPodeInteragir() || !ivCommentAccess(dialog?.dataset.ivCommentOwner).allowed) return;
        alvoRespostaUid = uid;
        alvoRespostaHandle = handle;
        alvoRespostaNome = nome || "Usuário";
        alvoEhResposta = Boolean(ehResposta);
        alvoRespostaId = alvoEhResposta ? respostaAlvoId : "";
        elemento
          .querySelectorAll(".form-resposta-comentario")
          .forEach(form => {
            if (form !== formResposta) form.hidden = true;
          });
        alvo.textContent = alvoRespostaHandle
          ? `Respondendo a @${alvoRespostaHandle}`
          : `Respondendo a ${alvoRespostaNome}`;
        formResposta.hidden = false;
        inputResposta.focus();
      }
      responder.addEventListener("click", () => {
        abrirFormularioResposta({
          uid: comentario.uid || "",
          handle: handleComentario || "",
          nome: obterNomePorUid(
            comentario.uid,
            comentario.autor || "Usuário"
          ),
          ehResposta: false
        });
      });
      cancelar.addEventListener("click", () => {
        formResposta.hidden = true;
        inputResposta.value = "";
      });
      const listaRespostas = document.createElement("div");
      listaRespostas.className = "lista-respostas-comentario";
      listaRespostas.hidden = true;
      const verRespostas = document.createElement("button");
      verRespostas.type = "button";
      verRespostas.className = "comentario-ver-respostas";
      verRespostas.setAttribute("aria-expanded", "false");
      verRespostas.hidden = true;
      let respostasExpandidas = false;
      let quantidadeRespostas = 0;
      let versaoRespostas = 0;
      const atualizarBotaoRespostas = quantidade => {
        if (!bloco.isConnected || carregamentosComentarios.get(postId) !== versao) return;
        quantidadeRespostas = quantidade;
        verRespostas.hidden = quantidade === 0;
        if (quantidade === 0) respostasExpandidas = false;
        listaRespostas.hidden = !respostasExpandidas;
        verRespostas.setAttribute("aria-expanded", String(respostasExpandidas));
        verRespostas.textContent = respostasExpandidas ? "Ocultar respostas" :
          `Ver ${quantidade} resposta${quantidade === 1 ? "" : "s"}`;
      };
      const consultarQuantidadeRespostas = async () => {
        const consulta = ++versaoRespostas;
        try {
          const resultado = await getDocs(collection(db, "posts", postId, "comentarios", item.id, "respostas"));
          if (consulta !== versaoRespostas || !bloco.isConnected || carregamentosComentarios.get(postId) !== versao) return;
          respostasPorComentario.set(chaveResposta(postId, item.id), resultado.size);
          atualizarBotaoRespostas(resultado.size);
        } catch (erro) {
          console.error("Erro ao verificar respostas do comentário:", erro);
        }
      };
      const carregarRespostasVisiveis = async () => {
        ++versaoRespostas;
        respostasExpandidas = true;
        verRespostas.setAttribute("aria-expanded", "true");
        verRespostas.textContent = "Ocultar respostas";
        listaRespostas.hidden = false;
        await carregarRespostasDoComentario(postId, item.id, listaRespostas, abrirFormularioResposta, atualizarBotaoRespostas);
        if (!respostasExpandidas) listaRespostas.hidden = true;
      };
      verRespostas.addEventListener("click", async () => {
        if (verRespostas.disabled) return;
        if (respostasExpandidas) {
          respostasExpandidas = false;
          listaRespostas.hidden = true;
          verRespostas.setAttribute("aria-expanded", "false");
          atualizarBotaoRespostas(quantidadeRespostas);
          const prefixo = `${postId}:resposta:${item.id}:`;
          for (const [chave, cancelar] of unsubscribeCurtidasItens) if (chave.startsWith(prefixo)) { cancelar(); unsubscribeCurtidasItens.delete(chave); }
        } else {
          verRespostas.disabled = true;
          try { await carregarRespostasVisiveis(); } finally { verRespostas.disabled = false; }
        }
      });
      formResposta.addEventListener("submit", async event => {
        event.preventDefault();
        if (!usuarioPodeInteragir() || !ivCommentAccess(dialog?.dataset.ivCommentOwner).allowed) return;
        const textoResposta = inputResposta.value.trim();
        if (!textoResposta || enviar.disabled) return;
        enviar.disabled = true;
        try {
          const usuario = auth.currentUser;
          await ivCommentVerify(dialog?.dataset.ivCommentOwner, usuario.uid);
          const respostaRef = await criarComMencoes(
            collection(
              db,
              "posts",
              postId,
              "comentarios",
              item.id,
              "respostas"
            ),
            {
              uid: usuario.uid,
              autor: obterNomePerfilAtual(),
              texto: textoResposta,
              respondendoUid: alvoRespostaUid,
              respondendoA: alvoEhResposta ? alvoRespostaHandle : "",
              respondendoRespostaId: alvoRespostaId,
              criadoEm: serverTimestamp()
            }, { tipo: "resposta", postId, comentarioId: item.id }
          );
          inputResposta.value = "";
          await criarNotificacao({
            destinatarioUid: alvoRespostaUid,
            tipo: "resposta_comentario",
            postId,
            comentarioId: item.id,
            respostaId: respostaRef.id,
            eventoId: idNotificacao(
              "resposta",
              postId,
              item.id,
              respostaRef.id
            )
          }).catch(erro => console.warn("Notificação de resposta:", erro));
          formResposta.hidden = true;
          await carregarRespostasVisiveis();
          atualizarContagemComentariosPost(postId);
          mostrarMensagem("Resposta enviada.");
        } catch (erro) {
          console.error("Erro ao responder comentário:", erro);
          mostrarMensagem(
            erro.code ? `Não foi possível responder (${erro.code}).` : (erro.message || "Não foi possível responder."),
            "erro",
            8000
          );
        } finally { enviar.disabled = false; }
      });
      bloco.append(caixa, formResposta, verRespostas, listaRespostas);
      elemento.appendChild(bloco);
      void consultarQuantidadeRespostas();
    });
    ordenarComentariosVisiveis(elemento);
    ivCommentSyncDialog(dialog);
  } catch (erro) {
    console.error("Erro ao carregar comentários:", erro);
    if (carregamentosComentarios.get(postId) !== versao) return;
    exibirEstadoComentarios(elemento, "error", () => carregarComentarios(postId, elemento));
  }
}

function formatarData(timestamp) {
  if (!timestamp?.toDate) return "Agora";
  return timestamp.toDate().toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

// --- Painel administrativo e notícias ---
const noticiasFeed = document.getElementById("noticias-feed");
const adminModal = document.getElementById("admin-modal");
const adminFechar = document.getElementById("admin-fechar");
const adminLoginArea = document.getElementById("admin-login-area");
const adminTools = document.getElementById("admin-tools");
const adminLoginForm = document.getElementById("admin-login-form");
const adminLoginMsg = document.getElementById("admin-login-msg");
const adminToolsMsg = document.getElementById("admin-tools-msg");
const adminNome = document.getElementById("admin-nome");
const adminNoticiaForm = document.getElementById("admin-noticia-form");
const adminNoticiasList = document.getElementById("admin-noticias-list");
const btnPublicarNoticia = document.getElementById("btn-publicar-noticia");
const noticiaImagemInput = document.getElementById("noticia-imagem");
const noticiaImagemPreview = document.getElementById("noticia-imagem-preview");
const noticiaImagemPreviewImg = document.getElementById("noticia-imagem-preview-img");
const noticiaImagemRemover = document.getElementById("noticia-imagem-remover");
const adminSair = document.getElementById("admin-sair");
const adminAtualizar = document.getElementById("admin-atualizar");
const adminMenuItens = [...document.querySelectorAll(".admin-menu-item")];
const adminViews = [...document.querySelectorAll(".admin-view")];
const adminDashboardStatus = document.getElementById("admin-dashboard-status");
const adminMetricaUsuarios = document.getElementById("admin-metrica-usuarios");
const adminMetricaPublicacoes = document.getElementById("admin-metrica-publicacoes");
const adminMetricaComentarios = document.getElementById("admin-metrica-comentarios");
const adminMetricaCurtidas = document.getElementById("admin-metrica-curtidas");
const adminMetricaDenuncias = document.getElementById("admin-metrica-denuncias");
const adminUsuariosAtivos = document.getElementById("admin-usuarios-ativos");
const adminDenunciasResumo = document.getElementById("admin-denuncias-resumo");
const adminPublicacoesBusca = document.getElementById("admin-publicacoes-busca");
const adminPublicacoesList = document.getElementById("admin-publicacoes-list");
const adminDenunciasList = document.getElementById("admin-denuncias-list");
const adminUsuariosBusca = document.getElementById("admin-usuarios-busca");
const adminUsuariosList = document.getElementById("admin-usuarios-list");
const adminTabDenuncias = document.getElementById("admin-tab-denuncias");
const adminNotificacaoForm = document.getElementById("admin-notificacao-form");
const adminNotificacaoDestinatario = document.getElementById("admin-notificacao-destinatario");
const adminNotificacaoTitulo = document.getElementById("admin-notificacao-titulo");
const adminNotificacaoTexto = document.getElementById("admin-notificacao-texto");
const adminNotificacaoContador = document.getElementById("admin-notificacao-contador");
const adminNotificacaoEnviar = document.getElementById("admin-notificacao-enviar");
const adminNotificacaoMsg = document.getElementById("admin-notificacao-msg");
configurarPreviewImagem(noticiaImagemInput, noticiaImagemPreview, noticiaImagemPreviewImg, noticiaImagemRemover);
function atualizarRotuloFotoNoticia() {
  const rotulo = document.getElementById("admin-foto-texto");
  if (rotulo) rotulo.textContent = noticiaImagemInput?.files?.[0]?.name || "Adicionar imagem (opcional)";
}
noticiaImagemInput?.addEventListener("change", atualizarRotuloFotoNoticia);
noticiaImagemRemover?.addEventListener("click", atualizarRotuloFotoNoticia);
adminNoticiaForm?.addEventListener("reset", () => queueMicrotask(atualizarRotuloFotoNoticia));
let noticiasSalvas = [];
let adminModalAberto = false;
let adminTabAtual = "dashboard";
let adminCarregandoDados = false;
let adminDenunciasCarregadas = false;
let adminDadosCache = {
  publicacoes: [],
  denuncias: [],
  usuarios: [],
  resumo: {
    usuarios: 0,
    publicacoes: 0,
    comentarios: 0,
    curtidas: 0,
    denuncias: null
  }
};

function adminTextoSeguro(valor, fallback = "") {
  const texto = String(valor ?? "").trim();
  return texto || fallback;
}
function adminResumoTexto(texto, limite = 180) {
  const limpo = adminTextoSeguro(texto);
  if (limpo.length <= limite) return limpo;
  return `${limpo.slice(0, limite - 1)}…`;
}
function adminAtivarTab(tab) {
  adminTabAtual = adminMenuItens.some(b=>b.dataset.adminTab===tab) ? tab : "dashboard";
  if(adminToolsMsg)adminToolsMsg.textContent="";
  document.getElementById("admin-section-select").value=adminTabAtual;
  adminMenuItens.forEach(botao => {
    const ativo = botao.dataset.adminTab === adminTabAtual;
    botao.classList.toggle("ativo", ativo);
    if (ativo) botao.setAttribute("aria-current", "page");
    else botao.removeAttribute("aria-current");
  });
  adminViews.forEach(view => {
    view.hidden = view.id !== `admin-view-${adminTabAtual}`;
  });
  if (adminModalAberto) {
    adminModal.querySelector(".admin-conteudo")?.scrollTo({ top: 0 });
    carregarAdminAba(adminTabAtual);
  }
}
function adminCriarChip(texto, alerta = false) {
  const chip = document.createElement("span");
  chip.className = alerta
    ? "admin-chip admin-chip-alerta"
    : "admin-chip";
  chip.textContent = texto;
  return chip;
}
function adminBotao(texto, classe = "") {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.textContent = texto;
  if (classe) botao.classList.add(classe);
  return botao;
}
function adminAbrirPost(postId) {
  fecharAdminModal();
  window.showPage?.("comunidade");
  window.setTimeout(() => {
    const card = document.getElementById(`post-${postId}`);
    if (!card) {
      mostrarMensagem("A publicação não está mais disponível.", "aviso");
      return;
    }
    soSalvos = false; temaFeed = ""; limparBuscaFeed(); atualizarFiltrosFeed();
    card.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
    card.classList.add("post-destaque-notificacao");
    window.setTimeout(
      () => card.classList.remove("post-destaque-notificacao"),
      1800
    );
  }, 150);
}
function adminPerfilLabel(uid) {
  const perfil = obterPerfil(uid);
  const nome = perfil?.nome || "Usuário";
  const username = perfil?.username ? `@${perfil.username}` : "";
  return { nome, username };
}
// Estatísticas administrativas: apenas registros existentes, sem consultas por interação.
let ivAdminAnalytics = null, ivAdminAnalyticsPeriod = 30;
const ivStatEl = id => document.getElementById(id);
const ivStatNumber = new Intl.NumberFormat('pt-BR');
function ivStatDate(value) { const ms = value?.toMillis?.(); return Number.isFinite(ms) ? ms : null; }
function ivStatDay(base, offset) { const d = new Date(base); d.setDate(d.getDate()+offset); return d.getTime(); }
function ivStatCompute(users, posts, days, now = new Date()) {
  const end = new Date(now); end.setHours(0,0,0,0); end.setDate(end.getDate()+1);
  const start = ivStatDay(end,-days), previous = ivStatDay(end,-days*2), cutoff = Math.min(end.getTime(),now.getTime());
  const step = days === 7 ? 1 : days === 30 ? 5 : 15;
  const bins = Array.from({length:Math.ceil(days/step)},(_,i)=>({start:ivStatDay(start,i*step),end:ivStatDay(start,Math.min(days,(i+1)*step)),users:0,posts:0}));
  const result = {bins, users:0, posts:0, previousUsers:0, previousPosts:0, unknownUsers:0, unknownPosts:0, authors:new Set(),start,end:cutoff,days};
  for (const [rows,key,prevKey,unknownKey] of [[users,'users','previousUsers','unknownUsers'],[posts,'posts','previousPosts','unknownPosts']]) {
    for (const row of rows) {
      const ms=ivStatDate(row.criadoEm);
      if(ms===null){result[unknownKey]++;continue;}
      if(ms>=previous && ms<start){result[prevKey]++;continue;}
      if(ms<start || ms>cutoff)continue;
      result[key]++;
      const bin=bins.find(b=>ms>=b.start&&ms<b.end);if(bin)bin[key]++;
      if(key==='posts'&&typeof row.uid==='string'&&row.uid)result.authors.add(row.uid);
    }
  }
  return result;
}
function ivStatChange(current, previous) {
  if(!previous) return current ? `+${ivStatNumber.format(current)} · anterior: 0` : 'Sem variação · anterior: 0';
  const pct=(current-previous)/previous*100;
  return `${pct>0?'+':''}${new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(pct)}% · anterior: ${ivStatNumber.format(previous)}`;
}
function ivAdminAnalyticsReset(message='Aguardando dados.') {
  ivAdminAnalytics=null;ivStatEl('iv-stat-content').hidden=true;ivStatEl('iv-stat-state').textContent=message;
  ivStatEl('iv-stat-chart').replaceChildren();ivStatEl('iv-stat-table').replaceChildren();
  for(const id of ['iv-stat-new-users','iv-stat-new-posts','iv-stat-authors','iv-stat-average','iv-stat-users-change','iv-stat-posts-change','iv-stat-chart-note','iv-admin-comments-scope','iv-admin-likes-scope'])ivStatEl(id).textContent='';
}
function ivAdminAnalyticsRender() {
  if(!ivAdminAnalytics || !adminModalAberto || !usuarioEhAdmin() || ivAdminAnalytics.uid!==auth.currentUser?.uid)return;
  const r=ivStatCompute(ivAdminAnalytics.users,ivAdminAnalytics.posts,ivAdminAnalyticsPeriod,ivAdminAnalytics.at);
  const dateFmt=new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit'});
  ivStatEl('iv-stat-state').textContent=`${dateFmt.format(r.start)} a ${dateFmt.format(r.end)} · atualizado às ${ivAdminAnalytics.at.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})} (horário local)`;
  ivStatEl('iv-stat-content').hidden=false;
  const values={'iv-stat-new-users':ivStatNumber.format(r.users),'iv-stat-new-posts':ivStatNumber.format(r.posts),'iv-stat-authors':ivStatNumber.format(r.authors.size),'iv-stat-average':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(r.posts/r.days),'iv-stat-users-change':ivStatChange(r.users,r.previousUsers),'iv-stat-posts-change':ivStatChange(r.posts,r.previousPosts)};
  for(const [id,val] of Object.entries(values))ivStatEl(id).textContent=val;
  const chart=ivStatEl('iv-stat-chart'), table=ivStatEl('iv-stat-table');chart.replaceChildren();table.replaceChildren();
  const peak=Math.max(1,...r.bins.flatMap(b=>[b.users,b.posts]));
  chart.style.setProperty('--iv-stat-columns',r.bins.length);
  for(const b of r.bins){
    const label=ivAdminAnalyticsPeriod===7?dateFmt.format(b.start):`${dateFmt.format(b.start)}–${dateFmt.format(ivStatDay(b.end,-1))}`;
    const group=document.createElement('div');group.className='iv-stat-group';
    const bars=document.createElement('div');bars.className='iv-stat-bars';
    for(const key of ['users','posts']){const slot=document.createElement('div');slot.className='iv-stat-slot';const bar=document.createElement('div');bar.className=`iv-stat-bar iv-stat-${key}`;bar.style.height=`${b[key]/peak*100}%`;const value=document.createElement('span');value.className='iv-stat-value';value.textContent=ivStatNumber.format(b[key]);slot.append(value,bar);bars.append(slot);}
    const tick=document.createElement('span');tick.className='iv-stat-tick';tick.textContent=label;group.append(bars,tick);chart.append(group);
    const tr=document.createElement('tr');for(const v of [label,b.users,b.posts]){const td=document.createElement('td');td.textContent=String(v);tr.append(td);}table.append(tr);
  }
  chart.setAttribute('aria-label',`Gráfico: ${r.users} novos perfis, ${r.posts} novas publicações em ${r.days} dias. Valores detalhados disponíveis na tabela.`);
  ivStatEl('iv-stat-chart-note').textContent=(r.users+r.posts===0?'Nenhum cadastro ou publicação no período. ':'')+`Escala: 0 a ${peak} por intervalo.`+(r.unknownUsers+r.unknownPosts?` ${r.unknownUsers} perfil(is) e ${r.unknownPosts} publicação(ões) sem data válida não entram no gráfico.`:'');
}
document.querySelectorAll('[data-iv-stat-period]').forEach(b=>b.addEventListener('click',()=>{ivAdminAnalyticsPeriod=Number(b.dataset.ivStatPeriod);document.querySelectorAll('[data-iv-stat-period]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));ivAdminAnalyticsRender();}));
function renderizarAdminDashboard() {
  if(!adminModalAberto || !usuarioEhAdmin())return;
  const resumo = adminDadosCache.resumo;
  if(!adminDenunciasCarregadas)resumo.denuncias=null;
  if (adminMetricaUsuarios) {
    adminMetricaUsuarios.textContent = ivAdminAnalytics ? ivStatNumber.format(ivAdminAnalytics.users.length) : "—";
  }
  if (adminMetricaPublicacoes) {
    adminMetricaPublicacoes.textContent = ivAdminAnalytics ? ivStatNumber.format(ivAdminAnalytics.posts.length) : "—";
  }
  if (adminMetricaComentarios) {
    const rows=ivAdminPosts.map(p=>estatisticasPosts.get(p.id)).filter(s=>s?.publicCommentsReady);
    adminMetricaComentarios.textContent=rows.length?ivStatNumber.format(rows.reduce((sum,s)=>sum+Number(s.comentarios||0),0)):'—';
    ivStatEl('iv-admin-comments-scope').textContent=`${rows.length} de ${ivAdminPosts.length} posts com dados carregados`;
  }
  if (adminMetricaCurtidas) {
    const rows=ivAdminPosts.map(p=>estatisticasPosts.get(p.id)).filter(s=>s?.publicLikesReady);
    adminMetricaCurtidas.textContent=rows.length?ivStatNumber.format(rows.reduce((sum,s)=>sum+Number(s.likes||0),0)):'—';
    ivStatEl('iv-admin-likes-scope').textContent=`${rows.length} de ${ivAdminPosts.length} posts com dados carregados`;
  }
  if (adminMetricaDenuncias) {
    adminMetricaDenuncias.textContent =
      resumo.denuncias === null ? "…" : String(resumo.denuncias);
  }
  if (adminTabDenuncias) {
    const badge = document.getElementById("admin-denuncias-badge");
    if (badge) {
      badge.hidden = !resumo.denuncias;
      badge.textContent = resumo.denuncias ? String(resumo.denuncias) : "";
    }
    adminTabDenuncias.classList.toggle(
      "tem-alerta",
      Boolean(resumo.denuncias)
    );
  }
  if (adminDashboardStatus) {
    adminDashboardStatus.textContent = ivAdminAnalytics ? "Dados atualizados" : "Estatísticas indisponíveis";
  }
  ivAdminAnalyticsRender();
  if (adminUsuariosAtivos) {
    adminUsuariosAtivos.replaceChildren();
    const ativos = [...adminDadosCache.usuarios]
      .sort((a, b) => b.posts - a.posts)
      .slice(0, 5);
    if (!ativos.length) {
      const vazio = document.createElement("p");
      vazio.textContent = "Nenhum usuário encontrado.";
      adminUsuariosAtivos.appendChild(vazio);
    }
    ativos.forEach(usuario => {
      const linha = document.createElement("div");
      linha.className = "admin-ranking-item";
      const identidade = document.createElement("div");
      identidade.className = "admin-ranking-identidade";
      const nome = document.createElement("strong");
      nome.textContent = usuario.nome;
      const handle = document.createElement("span");
      handle.textContent = usuario.username
        ? `@${usuario.username}`
        : "Sem nome de usuário";
      identidade.append(nome, handle);
      const numero = document.createElement("span");
      numero.className = "admin-ranking-numero";
      numero.textContent =
        usuario.posts === 1
          ? "1 publicação"
          : `${usuario.posts} publicações`;
      linha.append(identidade, numero);
      adminUsuariosAtivos.appendChild(linha);
    });
  }
  if (adminDenunciasResumo) {
    adminDenunciasResumo.replaceChildren();
    if (!adminDenunciasCarregadas) {
      const aviso = document.createElement("p");
      aviso.textContent = "Abra a aba Denúncias para carregar a moderação.";
      adminDenunciasResumo.appendChild(aviso);
      return;
    }
    const ultimas = [...adminDadosCache.denuncias]
      .sort((a, b) => b.criadoMs - a.criadoMs)
      .slice(0, 5);
    if (!ultimas.length) {
      const vazio = document.createElement("p");
      vazio.textContent = "Nenhuma denúncia pendente.";
      adminDenunciasResumo.appendChild(vazio);
    }
    ultimas.forEach(denuncia => {
      const linha = document.createElement("button");
      linha.type = "button";
      linha.className = "admin-resumo-denuncia";
      const info = document.createElement("div");
      info.className = "admin-ranking-identidade";
      const titulo = document.createElement("strong");
      titulo.textContent = denuncia.tipoLabel;
      const meta = document.createElement("small");
      meta.textContent = `${denuncia.denuncianteNome} • ${formatarData(denuncia.criadoEm)}`;
      info.append(titulo, meta);
      const abrir = document.createElement("span");
      abrir.className = "admin-ranking-numero";
      abrir.textContent = "Ver";
      linha.append(info, abrir);
      linha.addEventListener("click", () => adminAtivarTab("denuncias"));
      adminDenunciasResumo.appendChild(linha);
    });
  }
}
function renderizarAdminPublicacoes() {
  if (!adminPublicacoesList) return;
  const termo = (adminPublicacoesBusca?.value || "")
    .trim()
    .toLowerCase();
  const authorBox=ivUsersEl('iv-admin-author-filter');authorBox.hidden=!ivAdminAuthorFilter;authorBox.querySelector('span').textContent=ivAdminAuthorFilter?'Autor: '+ivAdminAuthorFilter.nome:'';
  const itens = adminDadosCache.publicacoes.filter(post => {
    if(ivAdminAuthorFilter && post.uid!==ivAdminAuthorFilter.uid)return false;
    if (!termo) return true;
    const perfil = adminPerfilLabel(post.uid);
    const campo = [
      post.titulo,
      post.texto,
      perfil.nome,
      perfil.username
    ].join(" ").toLowerCase();
    return campo.includes(termo.replace(/^@/, ""));
  });
  adminPublicacoesList.replaceChildren();
  if (!itens.length) {
    const vazio = document.createElement("p");
    vazio.textContent = "Nenhuma publicação encontrada.";
    adminPublicacoesList.appendChild(vazio);
    return;
  }
  itens.forEach(post => {
    const item = document.createElement("article");
    item.className = "admin-item";
    const topo = document.createElement("div");
    topo.className = "admin-item-topo";
    const identidade = document.createElement("div");
    identidade.className = "admin-item-identidade";
    const titulo = document.createElement("strong");
    titulo.textContent = post.titulo || "Publicação";
    const perfil = adminPerfilLabel(post.uid);
    const meta = document.createElement("small");
    meta.textContent = `${perfil.nome}${perfil.username ? ` • ${perfil.username}` : ""} • ${formatarData(post.criadoEm)}`;
    identidade.append(titulo, meta);
    const acoes = document.createElement("div");
    acoes.className = "admin-item-acoes";
    const ver = adminBotao("Ver no feed");
    ver.addEventListener("click", () => adminAbrirPost(post.id));
    const excluir = adminBotao("Excluir", "admin-acao-perigo");
    excluir.addEventListener("click", async () => {
      if (!window.confirm(`Excluir a publicação "${post.titulo || "Publicação"}"?`)) {
        return;
      }
      excluir.disabled = true;
      try {
        await deleteDoc(doc(db, "posts", post.id));
        adminToolsMsg.textContent = "Publicação excluída.";
        adminToolsMsg.className = "admin-msg sucesso";
        adminDadosCache.publicacoes = adminDadosCache.publicacoes.filter(
          item => item.id !== post.id
        );
        renderizarAdminPublicacoes();
      } catch (erro) {
        console.error("Erro ao excluir publicação no painel:", erro);
        adminToolsMsg.textContent =
          `Não foi possível excluir (${erro.code || "erro"}).`;
        adminToolsMsg.className = "admin-msg erro";
        excluir.disabled = false;
      }
    });
    acoes.append(ver, excluir);
    topo.append(identidade, acoes);
    const texto = document.createElement("p");
    texto.className = "admin-item-texto";
    texto.textContent = adminResumoTexto(post.texto, 220);
    const chips = document.createElement("div");
    chips.className = "admin-item-meta";
    chips.append(
      adminCriarChip(`${post.likes} curtidas`),
      adminCriarChip(`${post.comentarios} comentários`),
      adminCriarChip(
        `${post.denuncias} denúncias`,
        post.denuncias > 0
      )
    );
    item.append(topo, texto, chips);
    adminPublicacoesList.appendChild(item);
  });
}
// Diretório administrativo: filtros locais, sem consultas por tecla.
let ivUsersPage=0, ivUsersExpanded='', ivUsersReady=false, ivUsersActor='', ivAdminAuthorFilter=null, ivAdminNotifyTarget='';
const ivUsersEl=id=>document.getElementById(id);
const ivUsersNormalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function ivUsersResetState(){ivUsersPage=0;ivUsersExpanded='';ivUsersReady=false;ivUsersActor='';ivAdminAuthorFilter=null;ivAdminNotifyTarget='';adminNotificacaoDestinatario.replaceChildren();adminNotificacaoEnviar.disabled=true;adminUsuariosBusca.value='';ivUsersEl('iv-users-privacy').value='all';ivUsersEl('iv-users-sort').value='new';ivUsersEl('iv-users-status').textContent='Carregando perfis…';ivUsersEl('iv-users-page').textContent='';ivUsersEl('iv-users-prev').disabled=true;ivUsersEl('iv-users-next').disabled=true;ivUsersEl('iv-admin-author-filter').hidden=true;}
function ivUsersFilter(rows, term, privacy, sort){
 const q=ivUsersNormalize(term).replace(/^@/,'');
 const result=rows.filter(u=>(!q||ivUsersNormalize(`${u.nome} ${u.username} ${u.uid}`).includes(q))&&(privacy==='all'||(privacy==='private')===u.privateAccount));
 const date=u=>ivStatDate(u.criadoEm)??-Infinity;
 const name=(a,b)=>a.nome.localeCompare(b.nome,'pt-BR')||a.uid.localeCompare(b.uid);
 return result.sort((a,b)=>sort==='name'?name(a,b):sort==='posts'?(b.posts-a.posts||name(a,b)):sort==='old'?((date(a)===-Infinity?Infinity:date(a))-(date(b)===-Infinity?Infinity:date(b))||name(a,b)):(date(b)-date(a)||name(a,b)));
}
function ivAdminModerationPanel(user){
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const panel=el('div','iv-mod-panel'),head=el('strong','','Moderação da conta'),state=el('p','iv-mod-current','Consultando situação…');state.setAttribute('role','status');panel.append(head,state);
 const actor=auth.currentUser?.uid,uid=user.uid,ref=doc(db,'accountModeration',uid);
 const valid=()=>panel.isConnected&&adminModalAberto&&usuarioEhAdmin()&&auth.currentUser?.uid===actor&&ivUsersExpanded===uid;
 if(uid===actor||uidEhAdminPublico(uid)){state.textContent='Conta administrativa protegida.';return panel;}
 const form=el('form','iv-mod-form');form.hidden=true;
 const label=el('label','','Ação'),action=el('select');action.required=true;
 for(const [value,text] of [['','Selecione uma ação'],['warning','Advertir'],['suspended','Suspender temporariamente'],['banned','Banir interações'],['active','Revogar restrição / limpar advertência']]){const o=el('option','',text);o.value=value;action.append(o);}label.append(action);
 const duration=el('label','','Duração'),days=el('select');for(const d of [1,3,7,14,30]){const o=el('option','',`${d} ${d===1?'dia':'dias'}`);o.value=String(d);days.append(o);}duration.append(days);duration.hidden=true;
 const reasonLabel=el('label','','Motivo (visível ao usuário)'),reason=el('textarea');reason.required=true;reason.minLength=5;reason.maxLength=400;reason.rows=3;reason.placeholder='Explique a decisão de moderação';reasonLabel.append(reason);
 const submit=el('button','iv-mod-submit','Aplicar ação');submit.type='submit';submit.disabled=true;const note=el('small','','Suspensões e banimentos restringem novas interações; não excluem a conta nem impedem o acesso às configurações.');form.append(label,duration,reasonLabel,note,submit);panel.append(form);
 let ready=false,busy=false;
 const sync=()=>{duration.hidden=action.value!=='suspended';submit.disabled=!ready||busy||!action.value||reason.value.trim().length<5;};
 action.addEventListener('change',sync);reason.addEventListener('input',sync);
 function render(data){state.textContent=ivModLabel(data)+(data?.status==='suspended'&&data.until?.toDate?` · Até ${data.until.toDate().toLocaleString('pt-BR')}`:'')+(data?.reason?` · Motivo: ${data.reason}`:'');}
 async function load(){try{const snap=await getDocFromServer(ref);if(!valid())return;render(snap.exists()?snap.data():null);ready=true;form.hidden=false;sync();}catch{if(valid())state.textContent='Não foi possível consultar a situação. Atualize os dados do painel.';}}
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!valid()||!ready||busy||!form.reportValidity()||!action.value||reason.value.trim().length<5)return;
  const status=action.value,why=reason.value.trim(),count=Number(days.value);if(!['warning','suspended','banned','active'].includes(status)||why.length>400||![1,3,7,14,30].includes(count))return;
  if(!confirm(`Aplicar esta ação de moderação a ${user.nome}?`))return;
  busy=true;sync();state.textContent='Salvando ação…';
  try{const data={status,reason:why,until:status==='suspended'?Timestamp.fromMillis(Date.now()+count*86400000):null,updatedAt:serverTimestamp(),updatedBy:actor};await setDoc(ref,data);if(!valid())return;render(data);form.reset();}
  catch{if(valid())state.textContent='Não foi possível aplicar a ação. Confira as permissões e atualize o painel.';}
  finally{if(valid()){busy=false;sync();}}
 });
 queueMicrotask(load);return panel;
}
function renderizarAdminUsuarios() {
 if(!adminUsuariosList || !adminModalAberto || !usuarioEhAdmin())return;
 if(!ivUsersReady || ivUsersActor!==auth.currentUser?.uid)return;
 const usuarios=ivUsersFilter(adminDadosCache.usuarios,adminUsuariosBusca.value,ivUsersEl('iv-users-privacy').value,ivUsersEl('iv-users-sort').value);
 const size=20,pages=Math.max(1,Math.ceil(usuarios.length/size));ivUsersPage=Math.max(0,Math.min(ivUsersPage,pages-1));
 ivUsersEl('iv-users-status').textContent=`${usuarios.length} de ${adminDadosCache.usuarios.length} perfis cadastrados`;
 ivUsersEl('iv-users-page').textContent=`Página ${ivUsersPage+1} de ${pages}`;
 ivUsersEl('iv-users-prev').disabled=ivUsersPage===0;ivUsersEl('iv-users-next').disabled=ivUsersPage>=pages-1;
 adminUsuariosList.replaceChildren();
 if(!usuarios.length){const empty=document.createElement('p');empty.textContent='Nenhum perfil encontrado com esses filtros.';adminUsuariosList.append(empty);return;}
 for(const usuario of usuarios.slice(ivUsersPage*size,(ivUsersPage+1)*size)){
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const item=el('article','admin-item iv-users-item'),topo=el('div','iv-users-top'),avatar=el('span','iv-users-avatar',(usuario.nome[0]||'U').toUpperCase());
  if(/^data:image\/(jpeg|png|webp);base64,/i.test(usuario.foto)){const img=el('img');img.src=usuario.foto;img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>img.remove();avatar.append(img);}
  const identidade=el('div','admin-item-identidade');identidade.append(el('strong','',usuario.nome),el('small','',usuario.username?'@'+usuario.username:'Sem nome de usuário'));
  const toggle=adminBotao(ivUsersExpanded===usuario.uid?'Fechar detalhes':'Detalhes','iv-users-detail-button');toggle.setAttribute('aria-expanded',String(ivUsersExpanded===usuario.uid));
  toggle.onclick=()=>{ivUsersExpanded=ivUsersExpanded===usuario.uid?'':usuario.uid;renderizarAdminUsuarios();[...adminUsuariosList.querySelectorAll('.iv-users-detail-button')].find(b=>b.dataset.uid===usuario.uid)?.focus({preventScroll:true});};toggle.dataset.uid=usuario.uid;
  topo.append(avatar,identidade,toggle);const chips=el('div','admin-item-meta');chips.append(adminCriarChip(usuario.privateAccount?'Conta privada':'Conta pública'),adminCriarChip(`${usuario.posts} ${usuario.posts===1?'publicação':'publicações'}`));item.append(topo,chips);
  if(ivUsersExpanded===usuario.uid){
   const details=el('div','iv-users-details');
   const date=v=>ivStatDate(v)===null?'Não informada':formatarData(v);
   for(const [label,value] of [['Cadastro',date(usuario.criadoEm)],['Última publicação',date(usuario.ultimaPublicacao)],['UID',usuario.uid]]){const line=el('div','iv-users-field');line.append(el('small','',label),el(label==='UID'?'code':'strong','',value));details.append(line);}
   const actions=el('div','admin-item-acoes');const copy=adminBotao('Copiar UID');copy.onclick=async()=>{try{await navigator.clipboard.writeText(usuario.uid);copy.textContent='Copiado';}catch{copy.textContent='Selecione o UID';}};
   const verPosts=adminBotao('Ver publicações');verPosts.onclick=()=>{ivAdminAuthorFilter={uid:usuario.uid,nome:usuario.nome};adminPublicacoesBusca.value='';adminAtivarTab('publicacoes');};
   const notificar=adminBotao('Notificar');notificar.disabled=usuario.uid===auth.currentUser?.uid;notificar.onclick=()=>{ivAdminNotifyTarget=usuario.uid;adminAtivarTab('notificacoes');};
   actions.append(copy,verPosts,notificar);details.append(actions,ivAdminModerationPanel(usuario));item.append(details);
  }
  adminUsuariosList.append(item);
 }
}
const IV_STORY_REPORT_REASONS = Object.freeze({spam:'Spam ou golpe',assedio:'Assédio ou discurso de ódio',inadequado:'Conteúdo inadequado',desinformacao:'Informação enganosa',outro:'Outro motivo'});
let ivStoryReportLimitReached = false;
async function ivAdminStoryPreview(report, target, button) {
  if (!usuarioEhAdmin()) return;
  if (!target.hidden) { target.hidden = true; button.textContent = 'Ver story'; return; }
  target.hidden = false; button.textContent = 'Ocultar story'; target.textContent = 'Carregando…';
  try {
    const snap = await getDocFromServer(doc(db, 'storyMedia', report.storyId));
    if (!usuarioEhAdmin() || !adminModalAberto || !target.isConnected || target.hidden) return;
    if (!snap.exists() || snap.data().uid !== report.ownerUid) { target.textContent = 'Story excluído ou indisponível.'; return; }
    const m = snap.data(); target.replaceChildren();
    const preview = document.createElement('div'); preview.className = 'iv-admin-story-preview';
    if (/^#[0-9a-f]{6}$/i.test(m.color || '')) preview.style.backgroundColor = m.color;
    if (m.kind === 'foto' && /^data:image\/jpeg;base64,/.test(m.photo || '')) {
      const image = document.createElement('img'); image.src = m.photo; image.alt = 'Foto do story denunciado'; preview.append(image);
    }
    if(m.kind==='post'){
      let original=null;try{if(typeof m.postId==='string'&&/^[A-Za-z0-9]{20}$/.test(m.postId)){const snap=await getDocFromServer(doc(db,'posts',m.postId));if(snap.exists())original={...snap.data(),id:snap.id};}}catch(error){console.warn('Publicação denunciada:',error);}
      if(!target.isConnected||target.hidden)return;preview.classList.add('ivs-sharing-post');preview.append(ivSharedPostCard(original));
    }
    if (m.text) { const text = document.createElement('p'); text.textContent = m.text; text.style.fontWeight = m.bold ? '700' : '400'; text.dataset.position = m.position; preview.append(text); }
    target.append(preview);
  } catch (error) { if (target.isConnected) target.textContent = 'Não foi possível carregar o story.'; }
}
// Central de revisão: histórico de sessão, sem novas permissões de escrita.
const ivReviewEl=id=>document.getElementById('iv-review-'+id);
let ivReviewPage=0,ivReviewDone=[],ivReviewBusy=false,ivReviewGeneration=0;
function ivReviewReset(){++ivReviewGeneration;ivReviewPage=0;ivReviewDone=[];ivReviewBusy=false;adminDenunciasCarregadas=false;adminDadosCache.denuncias=[];adminDadosCache.resumo.denuncias=null;ivStoryReportLimitReached=false;ivReviewEl('search').value='';ivReviewEl('type').value='all';ivReviewEl('status').value='pending';ivReviewEl('sort').value='new';ivReviewEl('pending').textContent='—';ivReviewEl('targets').textContent='—';ivReviewEl('done').textContent='0';ivReviewEl('info').textContent='Carregando denúncias…';ivReviewEl('page').textContent='';ivReviewEl('prev').disabled=true;ivReviewEl('next').disabled=true;adminDenunciasList.replaceChildren();}
function ivReviewKey(d){return d.tipo==='story'?'stories/'+d.storyId:d.contentRef?.path||'';}
function ivReviewNorm(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function ivReviewFilter(items,type,term,sort,counts){const q=ivReviewNorm(term).trim().replace(/^@/,'');return items.filter(d=>(type==='all'||type===d.tipo)&&(!q||ivReviewNorm([d.autorConteudo,d.ownerUid,d.denuncianteNome,d.denuncianteUsername,d.textoConteudo,d.tipoLabel].join(' ')).includes(q))).sort((a,b)=>sort==='old'?a.criadoMs-b.criadoMs:sort==='count'?(counts.get(ivReviewKey(b))||0)-(counts.get(ivReviewKey(a))||0)||b.criadoMs-a.criadoMs:b.criadoMs-a.criadoMs);}
function ivReviewNode(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
async function ivReviewPreview(d,box,button){
 if(!usuarioEhAdmin()||!adminModalAberto)return;
 if(d.tipo==='story'){await ivAdminStoryPreview(d,box,button);return;}
 if(!box.hidden){box.hidden=true;button.textContent='Ver conteúdo';return;}
 const actor=auth.currentUser?.uid,generation=ivReviewGeneration;
 const valid=()=>box.isConnected&&!box.hidden&&adminModalAberto&&usuarioEhAdmin()&&auth.currentUser?.uid===actor&&generation===ivReviewGeneration;
 box.hidden=false;button.textContent='Ocultar conteúdo';box.textContent='Carregando conteúdo original…';
 try{const snap=await getDocFromServer(d.contentRef);if(!valid())return;if(!snap.exists()){box.textContent='Conteúdo excluído ou indisponível.';return;}const data=snap.data();box.replaceChildren();box.append(ivReviewNode('strong','',d.tipo==='post'?data.titulo||'Publicação':d.tipoLabel),ivReviewNode('p','iv-review-fulltext',data.texto||''));
 if(d.tipo==='post'){const images=ivReviewNode('div','iv-review-images');for(const src of fotosDoPost(data).slice(0,5)){if(typeof src!=='string'||!/^data:image\/(jpeg|png|webp|gif);base64,/i.test(src))continue;const img=ivReviewNode('img');img.alt='Imagem da publicação denunciada';img.src=src;img.loading='lazy';img.onerror=()=>img.remove();images.append(img);}if(images.childElementCount)box.append(images);}
 }catch{if(valid())box.textContent='Não foi possível carregar o conteúdo. Confira as permissões.';}
}
function ivReviewModerate(d){if(!usuarioEhAdmin()||!adminModalAberto||!d.ownerUid)return;ivUsersPage=0;ivUsersExpanded=d.ownerUid;adminUsuariosBusca.value=d.ownerUid;ivUsersEl('iv-users-privacy').value='all';ivUsersEl('iv-users-sort').value='new';adminAtivarTab('usuarios');}
function ivReviewAffected(d,remove,items){if(!remove)return [d];const key=ivReviewKey(d);return items.filter(x=>{const k=ivReviewKey(x);return k===key||(d.tipo!=='story'&&k.startsWith(key+'/'));});}
async function ivReviewResolve(d,remove){
 if(ivReviewBusy||!usuarioEhAdmin()||!adminModalAberto)return;
 const affected=ivReviewAffected(d,remove,adminDadosCache.denuncias);if(!affected.length)return;
 if(affected.length>400){adminToolsMsg.textContent='Há muitas denúncias vinculadas. Resolva parte delas antes de excluir o conteúdo.';adminToolsMsg.className='admin-msg erro';return;}
 if(remove&&!window.confirm(`Excluir o conteúdo denunciado e resolver ${affected.length} denúncia(s) carregada(s) vinculada(s)?`))return;
 const actor=auth.currentUser?.uid,generation=ivReviewGeneration;const valid=()=>adminModalAberto&&usuarioEhAdmin()&&auth.currentUser?.uid===actor&&generation===ivReviewGeneration;
 ivReviewBusy=true;renderizarAdminDenuncias();
 try{await runTransaction(db,async batch=>{
 const selected=await batch.get(d.reportRef);if(!selected.exists()||(d.tipo==='story'&&selected.data().status!=='pending'))throw Error('Denúncia já revisada');
 for(const item of affected){if(item.tipo==='story')batch.update(item.reportRef,{status:remove?'removed':'dismissed',reviewedAt:serverTimestamp()});else batch.delete(item.reportRef);}
 if(remove){if(d.tipo==='story'){for(const c of ['stories','storyMedia','storyHighlights'])batch.delete(doc(db,c,d.storyId));}else batch.delete(d.contentRef);}
 });if(!valid())return;
 const paths=new Set(affected.map(x=>x.reportRef.path));adminDadosCache.denuncias=adminDadosCache.denuncias.filter(x=>!paths.has(x.reportRef.path));
 ivReviewDone.push(...affected.map(x=>({...x,decision:remove?'Conteúdo removido':'Denúncia dispensada',decisionAt:Date.now()})));
 if(remove&&d.tipo==='post')ivAdminPosts=ivAdminPosts.filter(p=>p.id!==d.postId);
 prepararAdminDadosLeves();renderizarAdminDashboard();if(adminTabAtual==='publicacoes')renderizarAdminPublicacoes();
 adminToolsMsg.textContent=remove?'Conteúdo removido e denúncias vinculadas carregadas resolvidas.':'Denúncia dispensada; o conteúdo foi mantido.';adminToolsMsg.className='admin-msg sucesso';
 }catch(e){if(valid()){adminToolsMsg.textContent='Não foi possível concluir a revisão. Atualize os dados e tente novamente.';adminToolsMsg.className='admin-msg erro';}}
 finally{if(valid()){ivReviewBusy=false;if(adminTabAtual==='denuncias')renderizarAdminDenuncias();}}
}
function renderizarAdminDenuncias(){
 if(!adminDenunciasList||!adminModalAberto||!usuarioEhAdmin()||!adminDenunciasCarregadas)return;
 const pending=adminDadosCache.denuncias,counts=new Map();for(const d of pending)counts.set(ivReviewKey(d),(counts.get(ivReviewKey(d))||0)+1);
 const done=ivReviewEl('status').value==='done';const sortCounts=done?new Map():counts;if(done)for(const d of ivReviewDone)sortCounts.set(ivReviewKey(d),(sortCounts.get(ivReviewKey(d))||0)+1);const rows=ivReviewFilter(done?ivReviewDone:pending,ivReviewEl('type').value,ivReviewEl('search').value,ivReviewEl('sort').value,sortCounts);
 ivReviewEl('pending').textContent=String(pending.length);ivReviewEl('targets').textContent=String(counts.size);ivReviewEl('done').textContent=String(ivReviewDone.length);
 const size=15,pages=Math.max(1,Math.ceil(rows.length/size));ivReviewPage=Math.max(0,Math.min(ivReviewPage,pages-1));ivReviewEl('page').textContent=`Página ${ivReviewPage+1} de ${pages}`;ivReviewEl('prev').disabled=ivReviewPage===0;ivReviewEl('next').disabled=ivReviewPage>=pages-1;
 ivReviewEl('info').textContent=`${rows.length} ${done?'resolvidas nesta sessão':'pendentes com estes filtros'}.`+(ivStoryReportLimitReached?' Até 100 denúncias de Stories por consulta; atualize após revisar.':'')+(done?' Este histórico temporário é limpo ao fechar o painel.':'');
 adminDenunciasList.replaceChildren();if(!rows.length){adminDenunciasList.append(ivReviewNode('p','iv-review-empty','Nenhuma denúncia com estes filtros.'));return;}
 for(const d of rows.slice(ivReviewPage*size,(ivReviewPage+1)*size)){
 const item=ivReviewNode('article','admin-item iv-review-card'),top=ivReviewNode('div','iv-review-card-top');top.append(adminCriarChip(d.tipoLabel),adminCriarChip(done?d.decision:`${counts.get(ivReviewKey(d))||1} denúncia(s) carregada(s)`,!done&&(counts.get(ivReviewKey(d))||0)>1));
 const identity=ivReviewNode('div','admin-item-identidade');identity.append(ivReviewNode('strong','',d.autorConteudo),ivReviewNode('small','',`Denunciado por ${d.denuncianteNome}${d.denuncianteUsername?' ('+(d.denuncianteUsername.startsWith('@')?'':'@')+d.denuncianteUsername+')':''} · ${formatarData(d.criadoEm)}`));
 const text=ivReviewNode('p','admin-item-texto',adminResumoTexto(d.textoConteudo,300));item.append(top,identity,text);
 if(!done){const actions=ivReviewNode('div','admin-item-acoes'),box=ivReviewNode('div','iv-admin-story-review iv-review-preview');box.hidden=true;
 const preview=adminBotao(d.tipo==='story'?'Ver story':'Ver conteúdo');preview.onclick=()=>ivReviewPreview(d,box,preview);
 const mod=adminBotao('Moderar conta');mod.disabled=!d.ownerUid||ivReviewBusy;mod.onclick=()=>ivReviewModerate(d);
 const dismiss=adminBotao('Dispensar denúncia');dismiss.disabled=ivReviewBusy;dismiss.onclick=()=>ivReviewResolve(d,false);
 const remove=adminBotao('Excluir conteúdo','admin-acao-perigo');remove.disabled=ivReviewBusy;remove.onclick=()=>ivReviewResolve(d,true);
 actions.append(preview,mod,dismiss,remove);item.append(actions,box);}
 adminDenunciasList.append(item);
 }
}
for(const id of ['type','status','sort'])ivReviewEl(id).addEventListener('change',()=>{ivReviewPage=0;renderizarAdminDenuncias();});
ivReviewEl('search').addEventListener('input',()=>{ivReviewPage=0;renderizarAdminDenuncias();});
ivReviewEl('reset').onclick=()=>{ivReviewEl('search').value='';ivReviewEl('type').value='all';ivReviewEl('status').value='pending';ivReviewEl('sort').value='new';ivReviewPage=0;renderizarAdminDenuncias();};
ivReviewEl('prev').onclick=()=>{ivReviewPage--;renderizarAdminDenuncias();};ivReviewEl('next').onclick=()=>{ivReviewPage++;renderizarAdminDenuncias();};
function atualizarDestinatariosNotificacaoAdmin() {
  if (!adminNotificacaoDestinatario) return;
  const valorAnterior = adminNotificacaoDestinatario.value || "todos";
  adminNotificacaoDestinatario.replaceChildren();
  const todos = document.createElement("option");
  todos.value = "todos";
  todos.textContent = "Todos os usuários";
  adminNotificacaoDestinatario.appendChild(todos);
  [...adminDadosCache.usuarios]
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .forEach(usuario => {
      const option = document.createElement("option");
      option.value = usuario.uid;
      option.textContent = usuario.username
        ? `${usuario.nome} (@${usuario.username})`
        : usuario.nome;
      adminNotificacaoDestinatario.appendChild(option);
    });
  const existe = [...adminNotificacaoDestinatario.options]
    .some(option => option.value === valorAnterior);
  adminNotificacaoDestinatario.value = existe
    ? valorAnterior
    : "todos";
}
let ivAdminPosts=[], ivAdminSession="";
function prepararAdminDadosLeves(adminProfiles = null) {
  const denunciasPorPost = new Map();
  adminDadosCache.denuncias.forEach(denuncia => {
    if (!denuncia.postId) return;
    denunciasPorPost.set(
      denuncia.postId,
      (denunciasPorPost.get(denuncia.postId) || 0) + 1
    );
  });
  adminDadosCache.publicacoes = [...ivAdminPosts]
    .map(post => {
      const stats = obterEstatisticas(post.id);
      return {
        ...post,
        likes: Number(stats.likes || 0),
        comentarios: Number(stats.comentarios || 0),
        denuncias: Number(denunciasPorPost.get(post.id) || 0)
      };
    })
    .sort((a, b) => {
      const ta = a.criadoEm?.toMillis?.() || 0;
      const tb = b.criadoEm?.toMillis?.() || 0;
      return tb - ta;
    });
  const postsPorUsuario = new Map();
  ivAdminPosts.forEach(post => {
    if (!post.uid) return;
    postsPorUsuario.set(
      post.uid,
      (postsPorUsuario.get(post.uid) || 0) + 1
    );
  });
  const latest=new Map();for(const post of ivAdminPosts){const ts=ivStatDate(post.criadoEm);if(post.uid && ts!==null && (!latest.has(post.uid)||ts>ivStatDate(latest.get(post.uid))))latest.set(post.uid,post.criadoEm);}
  adminDadosCache.usuarios = (adminProfiles ?? [...perfisUsuarios.values()]).map(perfil => ({
    uid: perfil.uid,
    nome: perfil.nome || "Usuário",
    username: perfil.username || "",
    foto: perfil.foto || "",
    privateAccount: perfil.privateAccount===true,
    criadoEm: perfil.criadoEm,
    ultimaPublicacao: latest.get(perfil.uid),
    posts: Number(postsPorUsuario.get(perfil.uid) || 0),
    comentarios: 0,
    curtidasRecebidas: 0,
    atividade: Number(postsPorUsuario.get(perfil.uid) || 0)
  }));
  adminDadosCache.resumo.usuarios = adminDadosCache.usuarios.length;
  adminDadosCache.resumo.publicacoes = ivAdminPosts.length;
  adminDadosCache.resumo.comentarios = [...estatisticasPosts.values()]
    .reduce((total, stats) => total + Number(stats.comentarios || 0), 0);
  adminDadosCache.resumo.curtidas = [...estatisticasPosts.values()]
    .reduce((total, stats) => total + Number(stats.likes || 0), 0);
  if (adminDenunciasCarregadas) {
    adminDadosCache.resumo.denuncias = adminDadosCache.denuncias.length;
  }
}
async function carregarDenunciasAdmin(forcar = false) {
  const actor=auth.currentUser?.uid, epoch=ivAdminRequestEpoch;
  const valid=()=>actor===auth.currentUser?.uid && usuarioEhAdmin() && adminModalAberto && epoch===ivAdminRequestEpoch;
  if(!valid()||ivReviewBusy)return;
  if (adminDenunciasCarregadas && !forcar) {
    renderizarAdminDenuncias();
    return;
  }
  adminDenunciasCarregadas=false;
  ivReviewEl('info').textContent='Carregando denúncias…';
  ivReviewEl('pending').textContent='—';ivReviewEl('targets').textContent='—';
  if (adminDenunciasList) {
    adminDenunciasList.replaceChildren();
    const carregando = document.createElement("p");
    carregando.textContent = "Carregando denúncias...";
    adminDenunciasList.appendChild(carregando);
  }
  const denuncias = [];
  try {
    for (let indicePost = 0; indicePost < ivAdminPosts.length; indicePost++) {
      if(!valid())return;
      const post = ivAdminPosts[indicePost];
      const [denunciasPost, comentarios] = await Promise.all([
        getDocsFromServer(collection(db, "posts", post.id, "denuncias")),
        getDocsFromServer(collection(db, "posts", post.id, "comentarios"))
      ]);
      denunciasPost.forEach(reportDoc => {
        const report = reportDoc.data();
        const denunciante = adminPerfilLabel(report.uid);
        denuncias.push({
          tipo: "post",
          tipoLabel: "Publicação denunciada",
          postId: post.id,
          comentarioId: "",
          respostaId: "",
          reportId: reportDoc.id,
          reportRef: reportDoc.ref,
          contentRef: doc(db, "posts", post.id),
          criadoEm: report.criadoEm,
          criadoMs: report.criadoEm?.toMillis?.() || 0,
          denuncianteNome: denunciante.nome,
          denuncianteUsername: denunciante.username,
          ownerUid: post.uid,
          autorConteudo: adminPerfilLabel(post.uid).nome,
          textoConteudo:
            `${post.titulo || "Publicação"} — ${post.texto || ""}`
        });
      });
      for (const comentarioDoc of comentarios.docs) {
        const comentario = comentarioDoc.data();
        const [denunciasComentario, respostas] = await Promise.all([
          getDocsFromServer(
            collection(
              db,
              "posts",
              post.id,
              "comentarios",
              comentarioDoc.id,
              "denuncias"
            )
          ),
          getDocsFromServer(
            collection(
              db,
              "posts",
              post.id,
              "comentarios",
              comentarioDoc.id,
              "respostas"
            )
          )
        ]);
        denunciasComentario.forEach(reportDoc => {
          const report = reportDoc.data();
          const denunciante = adminPerfilLabel(report.uid);
          denuncias.push({
            tipo: "comentario",
            tipoLabel: "Comentário denunciado",
            postId: post.id,
            comentarioId: comentarioDoc.id,
            respostaId: "",
            reportId: reportDoc.id,
            reportRef: reportDoc.ref,
            contentRef: doc(
              db,
              "posts",
              post.id,
              "comentarios",
              comentarioDoc.id
            ),
            criadoEm: report.criadoEm,
            criadoMs: report.criadoEm?.toMillis?.() || 0,
            denuncianteNome: denunciante.nome,
            denuncianteUsername: denunciante.username,
            ownerUid: comentario.uid,
          autorConteudo: adminPerfilLabel(comentario.uid).nome,
            textoConteudo: comentario.texto || "Comentário"
          });
        });
        for (const respostaDoc of respostas.docs) {
          const resposta = respostaDoc.data();
          const denunciasResposta = await getDocsFromServer(
            collection(
              db,
              "posts",
              post.id,
              "comentarios",
              comentarioDoc.id,
              "respostas",
              respostaDoc.id,
              "denuncias"
            )
          );
          denunciasResposta.forEach(reportDoc => {
            const report = reportDoc.data();
            const denunciante = adminPerfilLabel(report.uid);
            denuncias.push({
              tipo: "resposta",
              tipoLabel: "Resposta denunciada",
              postId: post.id,
              comentarioId: comentarioDoc.id,
              respostaId: respostaDoc.id,
              reportId: reportDoc.id,
              reportRef: reportDoc.ref,
              contentRef: doc(
                db,
                "posts",
                post.id,
                "comentarios",
                comentarioDoc.id,
                "respostas",
                respostaDoc.id
              ),
              criadoEm: report.criadoEm,
              criadoMs: report.criadoEm?.toMillis?.() || 0,
              denuncianteNome: denunciante.nome,
              denuncianteUsername: denunciante.username,
              ownerUid: resposta.uid,
          autorConteudo: adminPerfilLabel(resposta.uid).nome,
              textoConteudo: resposta.texto || "Resposta"
            });
          });
        }
      }

      if (indicePost % 2 === 1) {
        await proximoFrame();
      }
    }
    if(!valid())return;
    const storyReports = await getDocsFromServer(query(collection(db,'storyReports'), where('status','==','pending'), limit(100)));
    ivStoryReportLimitReached = storyReports.size === 100;
    storyReports.forEach(reportDoc => {
      const report = reportDoc.data(), reporter = adminPerfilLabel(report.uid);
      denuncias.push({tipo:'story',tipoLabel:'Story denunciado',storyId:report.storyId,ownerUid:report.ownerUid,
        reportRef:reportDoc.ref,criadoEm:report.createdAt,criadoMs:report.createdAt?.toMillis?.() || 0,
        denuncianteNome:reporter.nome,denuncianteUsername:reporter.username.replace(/^@/,''),
        autorConteudo:adminPerfilLabel(report.ownerUid).nome,
        textoConteudo:(IV_STORY_REPORT_REASONS[report.reason] || 'Outro motivo') + (report.detail ? ' · '+report.detail : '')});
    });
    if (!valid()) return;
    adminDadosCache.denuncias = denuncias;
    adminDenunciasCarregadas = true;
    prepararAdminDadosLeves();
    renderizarAdminDenuncias();
    renderizarAdminDashboard();
    if (adminTabAtual === "publicacoes") {
      renderizarAdminPublicacoes();
    }
  } catch (erro) {
    if(!valid())return;
    ivReviewEl('info').textContent='Não foi possível consultar todas as denúncias. Atualize os dados.';
    console.error("Erro ao carregar denúncias:", erro);
    if (adminDenunciasList) {
      adminDenunciasList.replaceChildren();
      const falha = document.createElement("p");
      falha.textContent =
        `Não foi possível carregar as denúncias (${erro.code || "erro"}).`;
      adminDenunciasList.appendChild(falha);
    }
  }
}
let ivAdminRequestEpoch = 0;
async function carregarAdminExclusoes(actor, epoch) {
  const list = document.getElementById('admin-exclusoes-list');
  list.replaceChildren();
  const state=document.createElement('p'); state.textContent='Carregando pedidos…'; list.append(state);
  const valid=()=>actor===auth.currentUser?.uid && usuarioEhAdmin() && adminModalAberto && epoch===ivAdminRequestEpoch;
  try {
    const snap=await getDocsFromServer(query(collection(db,'accountDeletionRequests'),orderBy('createdAt','desc'),limit(100)));
    if(!valid()) return;
    list.replaceChildren();
    if(snap.empty){state.textContent='Nenhum pedido registrado.';list.append(state);return;}
    state.textContent=`${snap.size} registro(s) exibido(s) · até 100 mais recentes`;list.append(state);
    for(const entry of snap.docs){
      const card=document.createElement('article');card.className='admin-item';
      const title=document.createElement('strong');title.textContent='Pedido de exclusão';
      const date=document.createElement('small');date.textContent=entry.data().createdAt?.toDate ? formatarData(entry.data().createdAt) : 'Data indisponível';
      const uid=document.createElement('code');uid.className='admin-request-uid';uid.textContent=entry.id;
      const copy=adminBotao('Copiar UID','admin-copy-uid');copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(entry.id);copy.textContent='Copiado';}catch{copy.textContent='Selecione o UID para copiar';}});
      card.append(title,date,uid,copy);list.append(card);
    }
  } catch(error){if(valid()){state.textContent='Não foi possível consultar os pedidos. Verifique as permissões e tente atualizar.';list.replaceChildren(state);}}
}
async function carregarAdminAba(tab, forcar = false) {
  if (!usuarioEhAdmin() || !adminModalAberto) return;
  const actor=auth.currentUser?.uid, epoch=++ivAdminRequestEpoch;
  if(tab==='exclusoes') return carregarAdminExclusoes(actor,epoch);
  if(tab==='noticias'){renderizarAdminNoticias();return;}
  const valid=()=>actor===auth.currentUser?.uid && usuarioEhAdmin() && adminModalAberto && epoch===ivAdminRequestEpoch;
  let adminProfiles=null;
  const intendedRecipient=tab==='notificacoes'?(ivAdminNotifyTarget||adminNotificacaoDestinatario.value):'';
  ivAdminNotifyTarget='';
  if(tab==='usuarios'){ivUsersReady=false;ivUsersEl('iv-users-status').textContent='Carregando perfis…';adminUsuariosList.replaceChildren();ivUsersEl('iv-users-page').textContent='';ivUsersEl('iv-users-prev').disabled=true;ivUsersEl('iv-users-next').disabled=true;}
  if(tab==='notificacoes'){adminNotificacaoEnviar.disabled=true;adminNotificacaoDestinatario.replaceChildren();adminNotificacaoMsg.textContent='';}
  if(tab==='dashboard' && adminDashboardStatus){adminDashboardStatus.textContent='Atualizando dados…';ivAdminAnalyticsReset('Carregando estatísticas…');for(const el of [adminMetricaUsuarios,adminMetricaPublicacoes,adminMetricaComentarios,adminMetricaCurtidas])el.textContent='—';}
  try {
    if(['dashboard','publicacoes','usuarios','denuncias'].includes(tab)){
      if(tab==='dashboard'){
        const [posts,users]=await Promise.all([getDocsFromServer(collection(db,'posts')),getDocsFromServer(collection(db,'usuarios'))]);
        if(!valid())return;
        ivAdminPosts=posts.docs.map(d=>({...d.data(),id:d.id}));
        ivAdminAnalytics={uid:actor,at:new Date(),posts:ivAdminPosts.map(p=>({uid:p.uid,criadoEm:p.criadoEm})),users:users.docs.map(d=>({uid:d.id,criadoEm:d.data().criadoEm}))};
      }else if(tab==='usuarios'){
        const [posts,users]=await Promise.all([getDocsFromServer(collection(db,'posts')),getDocsFromServer(collection(db,'usuarios'))]);if(!valid())return;ivAdminPosts=posts.docs.map(d=>({...d.data(),id:d.id}));adminProfiles=users.docs.map(d=>({...d.data(),uid:d.id}));
      }else{
        const snap=await getDocsFromServer(query(collection(db,'posts'),orderBy('criadoEm','desc')));
        if(!valid())return;
        ivAdminPosts=snap.docs.map(d=>({id:d.id,...d.data()}));
      }
    }else if(tab==='notificacoes'){const users=await getDocsFromServer(collection(db,'usuarios'));if(!valid())return;adminProfiles=users.docs.map(d=>({...d.data(),uid:d.id}));}
  } catch(e){if(valid()){if(tab==='usuarios')ivUsersEl('iv-users-status').textContent='Falha ao consultar perfis. Use Atualizar dados.';if(tab==='dashboard'){adminDashboardStatus.textContent='Falha ao atualizar dados';ivAdminAnalyticsReset('Não foi possível carregar as estatísticas. Use Atualizar dados para tentar novamente.');}adminToolsMsg.textContent='Não foi possível carregar os dados. Tente atualizar.';adminToolsMsg.className='admin-msg erro';}return;}
  if(!valid())return;
  prepararAdminDadosLeves(adminProfiles);
  if(tab==='dashboard')renderizarAdminDashboard();
  else if(tab==='publicacoes')renderizarAdminPublicacoes();
  else if(tab==='usuarios'){ivUsersReady=true;ivUsersActor=actor;renderizarAdminUsuarios();}
  else if(tab==='denuncias')await carregarDenunciasAdmin(forcar);
  else if(tab==='notificacoes'){atualizarDestinatariosNotificacaoAdmin();if(intendedRecipient){if([...adminNotificacaoDestinatario.options].some(o=>o.value===intendedRecipient)){adminNotificacaoDestinatario.value=intendedRecipient;adminNotificacaoTitulo.focus();}else{adminNotificacaoDestinatario.value='';adminNotificacaoMsg.textContent='Destinatário indisponível. Selecione outro usuário.';}}adminNotificacaoEnviar.disabled=false;}
}
async function carregarAdminDados() {
  if (!usuarioEhAdmin() || adminCarregandoDados || ivReviewBusy) return;
  adminCarregandoDados = true;
  if (adminAtualizar) {
    adminAtualizar.disabled = true;
    adminAtualizar.textContent = "Atualizando...";
  }
  try {
    await carregarAdminAba(adminTabAtual, true);
  } finally {
    adminCarregandoDados = false;
    if (adminAtualizar) {
      adminAtualizar.disabled = false;
      adminAtualizar.textContent = "Atualizar dados";
    }
  }
}
async function enviarNotificacaoAdmin({
  destinatarioUid,
  titulo,
  texto,
  eventoId
}) {
  const admin = obterAdminAtual();
  if (!admin || !destinatarioUid || destinatarioUid === admin.uid) {
    return false;
  }
  await setDoc(
    doc(
      db,
      "notificacoes",
      destinatarioUid,
      "itens",
      eventoId
    ),
    {
      destinatarioUid,
      atorUid: admin.uid,
      tipo: "aviso_admin",
      postId: "",
      comentarioId: "",
      respostaId: "",
      titulo,
      texto,
      lida: false,
      criadoEm: serverTimestamp()
    }
  );
  return true;
}
adminMenuItens.forEach(botao => {
  botao.addEventListener("click", () => {
    adminAtivarTab(botao.dataset.adminTab);
  });
});
adminTools?.querySelectorAll("[data-admin-go]").forEach(botao => {
  botao.addEventListener("click", () => {
    adminAtivarTab(botao.dataset.adminGo);
    document.getElementById(`admin-view-${adminTabAtual}`)?.querySelector(".admin-view-topo h3")?.focus({ preventScroll: true });
  });
});
document.getElementById("admin-section-select").addEventListener("change",e=>adminAtivarTab(e.target.value));
adminAtualizar?.addEventListener("click", () => {
  carregarAdminDados();
});
adminPublicacoesBusca?.addEventListener("input", () => {
  renderizarAdminPublicacoes();
});
function ivUsersRefilter(){ivUsersPage=0;ivUsersExpanded='';renderizarAdminUsuarios();}
adminUsuariosBusca?.addEventListener('input',ivUsersRefilter);
for(const id of ['iv-users-privacy','iv-users-sort'])ivUsersEl(id).addEventListener('change',ivUsersRefilter);
ivUsersEl('iv-users-reset').onclick=()=>{adminUsuariosBusca.value='';ivUsersEl('iv-users-privacy').value='all';ivUsersEl('iv-users-sort').value='new';ivUsersRefilter();};
ivUsersEl('iv-users-prev').onclick=()=>{ivUsersPage--;ivUsersExpanded='';renderizarAdminUsuarios();};ivUsersEl('iv-users-next').onclick=()=>{ivUsersPage++;ivUsersExpanded='';renderizarAdminUsuarios();};
ivUsersEl('iv-admin-author-filter').querySelector('button').onclick=()=>{ivAdminAuthorFilter=null;renderizarAdminPublicacoes();};
adminNotificacaoTexto?.addEventListener("input", () => {
  if (adminNotificacaoContador) {
    adminNotificacaoContador.textContent =
      `${adminNotificacaoTexto.value.length} / 240`;
  }
});
adminNotificacaoForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const admin = obterAdminAtual();
  if (!admin) {
    adminNotificacaoMsg.textContent =
      "Sua sessão administrativa expirou.";
    adminNotificacaoMsg.className = "admin-msg erro";
    return;
  }
  const alvo = adminNotificacaoDestinatario.value;
  const titulo = adminNotificacaoTitulo.value.trim();
  const texto = adminNotificacaoTexto.value.trim();
  if (!titulo || !texto) return;
  if(!alvo)return;
  let destinatarios = [];
  if (alvo === "todos") {
    destinatarios = adminDadosCache.usuarios
      .map(usuario => usuario.uid)
      .filter(uid => uid && uid !== admin.uid);
  } else {
    destinatarios = [alvo].filter(
      uid => uid && uid !== admin.uid
    );
  }
  if (!destinatarios.length) {
    adminNotificacaoMsg.textContent =
      "Nenhum destinatário disponível.";
    adminNotificacaoMsg.className = "admin-msg erro";
    return;
  }
  const eventoId = idNotificacao(
    "aviso-admin",
    Date.now(),
    admin.uid
  );
  try {
    adminNotificacaoEnviar.disabled = true;
    adminNotificacaoEnviar.textContent = "Enviando...";
    adminNotificacaoMsg.textContent = "";
    let enviados = 0;
    for (const uid of destinatarios) {
      const enviado = await enviarNotificacaoAdmin({
        destinatarioUid: uid,
        titulo,
        texto,
        eventoId
      });
      if (enviado) enviados += 1;
    }
    event.target.reset();
    adminNotificacaoDestinatario.value = "todos";
    adminNotificacaoContador.textContent = "0 / 240";
    adminNotificacaoMsg.textContent =
      enviados === 1
        ? "Notificação enviada para 1 usuário."
        : `Notificação enviada para ${enviados} usuários.`;
    adminNotificacaoMsg.className = "admin-msg sucesso";
  } catch (erro) {
    console.error("Erro ao enviar notificação administrativa:", erro);
    adminNotificacaoMsg.textContent =
      `Não foi possível enviar (${erro.code || "erro"}).`;
    adminNotificacaoMsg.className = "admin-msg erro";
  } finally {
    adminNotificacaoEnviar.disabled = false;
    adminNotificacaoEnviar.textContent = "Enviar notificação";
  }
});

let adminFocoAnterior = null, ivAdminReturnHash='#home', ivAdminEntryChecking=false, ivAdminEntryEpoch=0, ivAdminLoginBusy=false;
function abrirAdminModal() {
  if (!adminModal || adminModalAberto) return;
  adminFocoAnterior = document.activeElement;
  if(location.hash!=='#admin'){
    ivAdminReturnHash=location.hash || '#home';
    history.pushState({ivAdmin:true},'', '#admin');
  }else ivAdminReturnHash='#home';
  fecharJanelaAuth();
  adminModal.hidden=false;adminModal.setAttribute('aria-hidden','false');
  document.body.classList.add('admin-modal-aberto');adminModalAberto=true;
  adminTabAtual='dashboard';
  const actor=auth.currentUser, epoch=++ivAdminEntryEpoch;
  ivAdminEntryChecking=Boolean(actor && ADMIN_EMAILS.has(String(actor.email||'').toLowerCase()));
  atualizarPainelAdmin(actor);
  if (ivAdminEntryChecking) {
    ivConfirmAdmin(actor, true).then(ok => {
      if (epoch === ivAdminEntryEpoch && auth.currentUser?.uid === actor.uid && !ok) {
        adminLoginMsg.textContent = 'A conta está sem permissão ativa para este painel.';
      }
    }).catch(() => {
      if (epoch === ivAdminEntryEpoch && auth.currentUser?.uid === actor.uid) {
        adminLoginMsg.textContent = 'Falha ao consultar a permissão. Confira sua conexão e tente entrar novamente.';
      }
    }).finally(() => {
      if (epoch !== ivAdminEntryEpoch || !adminModalAberto) return;
      ivAdminEntryChecking = false;
      atualizarPainelAdmin(auth.currentUser);
    });
  }
  window.setTimeout(()=>{if(adminModalAberto&&!ivAdminEntryChecking){if(usuarioEhAdmin())adminModal.querySelector('.admin-menu-item.ativo')?.focus({preventScroll:true});else document.getElementById('admin-id')?.focus();}},30);
}
function fecharAdminModal({preserveHash=false}={}) {
  if(!adminModal || !adminModalAberto)return;
  ++ivAdminEntryEpoch;++ivAdminRequestEpoch;ivAdminEntryChecking=false;ivAdminAnalyticsReset();ivUsersResetState();ivReviewReset();adminUsuariosList.replaceChildren();
  adminModal.hidden=true;adminModal.setAttribute('aria-hidden','true');
  document.body.classList.remove('admin-modal-aberto');adminModalAberto=false;
  document.getElementById('admin-senha').value='';document.getElementById('admin-senha').type='password';
  const toggle=document.getElementById('admin-password-toggle');toggle.textContent='Mostrar';toggle.setAttribute('aria-pressed','false');
  document.getElementById('admin-exclusoes-list').replaceChildren();
  if(adminLoginMsg)adminLoginMsg.textContent='';if(adminToolsMsg)adminToolsMsg.textContent='';
  if(!preserveHash && location.hash==='#admin'){
    history.replaceState(null,'',ivAdminReturnHash);window.showPage?.(ivAdminReturnHash.slice(1),false,false);
  }
  if(adminFocoAnterior?.isConnected)adminFocoAnterior.focus({preventScroll:true});adminFocoAnterior=null;
}
window.addEventListener('hashchange',()=>{if(location.hash==='#admin')abrirAdminModal();else if(adminModalAberto)fecharAdminModal({preserveHash:true});});
document.addEventListener('site:pagechange',()=>{if(adminModalAberto&&location.hash!=='#admin')fecharAdminModal({preserveHash:true});});
document.getElementById('admin-password-toggle').addEventListener('click',e=>{const field=document.getElementById('admin-senha'),show=field.type==='password';field.type=show?'text':'password';e.currentTarget.textContent=show?'Ocultar':'Mostrar';e.currentTarget.setAttribute('aria-pressed',String(show));});
adminFechar?.addEventListener("click", event => {
  event.stopPropagation();
  fecharAdminModal();
});

document.addEventListener("keydown", event => {
  if (!adminModalAberto) return;
  if (event.key === "Escape") { fecharAdminModal(); return; }
  if (event.key !== "Tab") return;
  const controles = [...adminModal.querySelectorAll('button, input, textarea, select, a[href], [tabindex="0"]')]
    .filter(el => !el.disabled && !el.closest('[hidden]') && el.getClientRects().length);
  if (!controles.length) return;
  const primeiro = controles[0], ultimo = controles[controles.length - 1];
  if (event.shiftKey && (document.activeElement === primeiro || !adminModal.contains(document.activeElement))) {
    event.preventDefault(); ultimo.focus();
  } else if (!event.shiftKey && (document.activeElement === ultimo || !adminModal.contains(document.activeElement))) {
    event.preventDefault(); primeiro.focus();
  }
});
function atualizarPainelAdmin(usuario) {
  if (!adminLoginArea || !adminTools) return;
  const admin = obterAdminAtual(usuario);
  const checking = adminModalAberto && (ivAdminEntryChecking);
  document.getElementById('admin-entry-loading').hidden=!checking;
  const estaLogadoComoAdmin = Boolean(admin) && !checking;
  adminLoginArea.hidden = estaLogadoComoAdmin || checking;
  adminTools.hidden = !estaLogadoComoAdmin;
  if(!estaLogadoComoAdmin){
    ++ivAdminRequestEpoch;ivAdminAnalyticsReset();ivUsersResetState();ivReviewReset();
    for(const id of ['admin-exclusoes-list','admin-publicacoes-list','admin-denuncias-list','admin-usuarios-list','admin-usuarios-ativos','admin-denuncias-resumo']) document.getElementById(id).replaceChildren();
    for(const id of ['admin-metrica-usuarios','admin-metrica-publicacoes','admin-metrica-comentarios','admin-metrica-curtidas','admin-metrica-denuncias'])document.getElementById(id).textContent='—';
  }
  const sessionNote=document.getElementById('admin-current-session');sessionNote.hidden=!usuario || Boolean(admin);sessionNote.textContent=sessionNote.hidden?'':'Você está em uma conta comum. Entrar aqui substituirá a sessão atual.';
  if (estaLogadoComoAdmin) {
    adminNome.replaceChildren();
    const textoPainel = document.createElement("span");
    textoPainel.textContent = `Painel de ${admin.nome}`;
    adminNome.append(textoPainel, criarSeloVerificado());
    adminNome.classList.add("admin-nome-verificado");
    adminAtivarTab(adminTabAtual);
    if (adminModalAberto && adminTabAtual !== "noticias") renderizarAdminNoticias();
  } else {
    adminNome.textContent = "Painel administrativo";
    adminNome.classList.remove("admin-nome-verificado");
  }
}
adminLoginForm?.addEventListener('submit',async event=>{
  event.preventDefault();if(ivAdminLoginBusy)return;
  const identifier=document.getElementById('admin-id').value.trim();
  const email=ADMIN_LOGIN_MAP[identifier.toUpperCase()]?.email || identifier.toLowerCase();
  const field=document.getElementById('admin-senha'), senha=field.value;
  if(!ADMIN_EMAILS.has(email)){adminLoginMsg.textContent='Não foi possível entrar. Confira suas credenciais e a autorização da conta.';adminLoginMsg.className='admin-msg erro';return;}
  if(auth.currentUser && auth.currentUser.email?.toLowerCase()!==email && !window.confirm('Entrar na conta administrativa substituirá sua sessão atual. Continuar?'))return;
  ivAdminLoginBusy=true;const submit=adminLoginForm.querySelector('[type="submit"]');submit.disabled=true;field.value='';
  adminLoginMsg.textContent='Verificando acesso…';adminLoginMsg.className='admin-msg';
  try{
    const credencial=await signInWithEmailAndPassword(auth,email,senha);
    try {
      if (!await ivConfirmAdmin(credencial.user, true)) {
        throw Object.assign(new Error(), {code: 'admin/sem-permissao'});
      }
    } catch (erro) {
      if (auth.currentUser?.uid === credencial.user.uid) await signOut(auth);
      throw erro;
    }
    event.target.reset();adminLoginMsg.textContent='';atualizarPainelAdmin(credencial.user);
  } catch (erro) {
    const mensagens = {
      'auth/invalid-credential': 'Confira o e-mail ou ID administrativo e a senha.',
      'auth/invalid-login-credentials': 'Confira o e-mail ou ID administrativo e a senha.',
      'auth/wrong-password': 'Confira o e-mail ou ID administrativo e a senha.',
      'auth/user-not-found': 'Confira o e-mail ou ID administrativo e a senha.',
      'auth/user-disabled': 'Esta conta está desativada. Fale com o responsável pelo projeto.',
      'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco antes de tentar novamente.',
      'auth/network-request-failed': 'Falha de conexão. Confira sua internet e tente novamente.',
      'unavailable': 'Não foi possível consultar a permissão agora. Tente novamente em instantes.',
      'permission-denied': 'O Firestore bloqueou a consulta da permissão. Confira as regras do projeto.',
      'admin/sem-permissao': 'Login aceito, mas a conta está sem permissão ativa para o painel.'
    };
    adminLoginMsg.textContent = mensagens[erro.code] || 'Falha ao verificar o acesso. Tente novamente em instantes.';
    adminLoginMsg.className = 'admin-msg erro';
  }
  finally{ivAdminLoginBusy=false;submit.disabled=false;field.value='';field.type='password';const toggle=document.getElementById('admin-password-toggle');toggle.textContent='Mostrar';toggle.setAttribute('aria-pressed','false');atualizarPainelAdmin(auth.currentUser);}
});
adminSair?.addEventListener("click", async () => {
  try{await signOut(auth);}catch(error){adminToolsMsg.textContent="Não foi possível encerrar a sessão. Tente novamente.";return;}
  atualizarPainelAdmin(null);
  if (adminLoginMsg) {
    adminLoginMsg.textContent = "Sessão administrativa encerrada.";
    adminLoginMsg.className = "admin-msg";
  }
});
adminNoticiaForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const admin = obterAdminAtual();
  if (!admin) {
    adminToolsMsg.textContent = "Sua sessão administrativa expirou. Entre novamente.";
    adminToolsMsg.className = "admin-msg erro";
    return;
  }
  const titulo = document.getElementById("noticia-titulo").value.trim();
  const texto = document.getElementById("noticia-texto").value.trim();
  let link = document.getElementById("noticia-link").value.trim();
  const arquivoImagem = noticiaImagemInput?.files?.[0] || null;
  if (!titulo || !texto) return;
  if (link && !ivNewsLink(link)) {
    adminToolsMsg.textContent = "O link precisa começar com http:// ou https://.";
    adminToolsMsg.className = "admin-msg erro";
    return;
  }
  try {
    btnPublicarNoticia.disabled = true;
    btnPublicarNoticia.textContent = arquivoImagem ? "Preparando imagem..." : "Publicando...";
    const imagem = arquivoImagem ? await comprimirImagem(arquivoImagem) : "";
    btnPublicarNoticia.textContent = "Publicando...";
    await addDoc(collection(db, "noticias"), {
      titulo,
      texto,
      link,
      imagem,
      autor: admin.nome,
      criadoEm: serverTimestamp()
    });
    event.target.reset();
    if (noticiaImagemPreview) noticiaImagemPreview.hidden = true;
    if (noticiaImagemPreviewImg) noticiaImagemPreviewImg.removeAttribute("src");
    adminToolsMsg.textContent = "Notícia publicada com sucesso.";
    adminToolsMsg.className = "admin-msg sucesso";
  } catch (erro) {
    console.error("Erro ao publicar notícia:", erro);
    const detalhe = erro?.message && !erro?.code ? erro.message : (erro.code || "erro");
    adminToolsMsg.textContent = `Não foi possível publicar a notícia (${detalhe}).`;
    adminToolsMsg.className = "admin-msg erro";
  } finally {
    btnPublicarNoticia.disabled = false;
    btnPublicarNoticia.textContent = "Publicar notícia";
  }
});
const consultaNoticias = query(collection(db, "noticias"), orderBy("criadoEm", "desc"));
onSnapshot(consultaNoticias, snapshot => {
  noticiasSalvas = snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
  renderizarNoticias();
  renderizarAdminNoticias();
}, erro => {
  console.error("Erro ao carregar notícias:", erro);
  if (noticiasFeed) {
    noticiasFeed.replaceChildren();
    const erroEl = document.createElement("div");
    erroEl.className = "noticias-vazio";
    erroEl.textContent = "Não foi possível carregar as notícias.";
    noticiasFeed.appendChild(erroEl);
  }
});
function renderizarNoticias() {
  if (!noticiasFeed) return;
  noticiasFeed.replaceChildren();
  if (!noticiasSalvas.length) {
    const vazio = document.createElement("div");
    vazio.className = "noticias-vazio";
    vazio.textContent = "Ainda não há notícias publicadas.";
    noticiasFeed.appendChild(vazio);
    return;
  }
  noticiasSalvas.slice(0, 6).forEach(noticia => {
    const card = document.createElement("article");
    card.className = "noticia-card";
    const topo = document.createElement("div");
    topo.className = "noticia-meta";
    const autor = document.createElement("span");
    autor.className = "noticia-autor-verificado";
    const prefixoAutor = document.createElement("span");
    prefixoAutor.textContent = noticia.autor ? `Por ${noticia.autor}` : "Equipe Inovação Verde";
    autor.append(prefixoAutor, criarSeloVerificado());
    const data = document.createElement("span");
    data.textContent = formatarData(noticia.criadoEm);
    topo.append(autor, data);
    if (noticia.imagem) {
      const imagem = document.createElement("img");
      imagem.className = "noticia-imagem";
      imagem.src = noticia.imagem;
      imagem.alt = `Imagem da notícia: ${noticia.titulo || "notícia"}`;
      imagem.loading = "lazy";
      imagem.decoding = "async";
      card.append(topo, imagem);
    } else {
      card.appendChild(topo);
    }
    const titulo = document.createElement("h3");
    titulo.textContent = noticia.titulo || "Notícia";
    const texto = document.createElement("p");
    texto.textContent = noticia.texto || "";
    card.append(titulo, texto);
    const fonteSegura = ivNewsLink(noticia.link);
    if (fonteSegura) {
      const link = document.createElement("a");
      link.href = fonteSegura;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Ver fonte →";
      link.className = "noticia-link";
      card.appendChild(link);
    }
    noticiasFeed.appendChild(card);
  });
}
function renderizarAdminNoticias() {
  if (!adminNoticiasList) return;
  adminNoticiasList.replaceChildren();
  if (!usuarioEhAdmin()) {
    const aviso = document.createElement("p");
    aviso.textContent = "Entre como administrador para gerenciar notícias.";
    adminNoticiasList.appendChild(aviso);
    return;
  }
  if (!noticiasSalvas.length) {
    const vazio = document.createElement("p");
    vazio.textContent = "Nenhuma notícia publicada.";
    adminNoticiasList.appendChild(vazio);
    return;
  }
  noticiasSalvas.forEach(noticia => {
    const linha = document.createElement("div");
    linha.className = "admin-noticia-item";
    const info = document.createElement("div");
    const titulo = document.createElement("strong");
    titulo.textContent = noticia.titulo || "Notícia";
    const meta = document.createElement("small");
    meta.textContent = `${noticia.autor || "Equipe"} • ${formatarData(noticia.criadoEm)}`;
    info.append(titulo, meta);
    const remover = document.createElement("button");
    remover.type = "button";
    remover.className = "btn-admin-remover";
    remover.textContent = "Excluir";
    remover.addEventListener("click", async () => {
      if (!window.confirm(`Excluir a notícia "${noticia.titulo || "Notícia"}"?`)) return;
      remover.disabled = true;
      try {
        await deleteDoc(doc(db, "noticias", noticia.id));
        adminToolsMsg.textContent = "Notícia excluída.";
        adminToolsMsg.className = "admin-msg sucesso";
      } catch (erro) {
        console.error("Erro ao excluir notícia:", erro);
        adminToolsMsg.textContent = `Não foi possível excluir a notícia (${erro.code || "erro"}).`;
        adminToolsMsg.className = "admin-msg erro";
        remover.disabled = false;
      }
    });
    linha.append(info, remover);
    adminNoticiasList.appendChild(linha);
  });
}



// --- Perfil público: lê apenas campos públicos do cache já utilizado pelo feed. ---
let publicProfileUsersReady = false, publicProfileUsersError = false, publicProfilePostsError = false;
let publicProfileRoute = "", publicProfileUid = "", publicProfileLimit = 6, publicProfileTab = "posts";
let publicProfileStatsKey = "", publicProfileStatsVersion = 0;
let publicProfileStatsResult = null;
const pp = id => document.getElementById(`public-profile-${id}`);
function publicProfileLink(uid) {
  // UID como identificador estável, mesmo que o usuário altere seu @.
  return `perfil/uid/${encodeURIComponent(uid)}`;
}
function publicProfileTrigger(el, uid) {
  if (!el || !uid) return;
  el.classList.add("public-profile-trigger");
  el.setAttribute("role", "link");
  el.tabIndex = 0;
  el.setAttribute("aria-label", "Abrir perfil do autor");
  const abrir = event => {
    event.preventDefault(); event.stopPropagation();
    fecharComentariosAtivos();
    const fromFeed = document.body.dataset.activePage === "comunidade";
    if (fromFeed) history.replaceState({...history.state, ivProfileScroll: window.scrollY}, "", location.href);
    window.showPage?.(publicProfileLink(uid));
    if (fromFeed && document.body.dataset.activePage === "perfil-publico") history.replaceState({...history.state, ivProfileFromFeed:true}, "", location.href);
  };
  el.addEventListener("click", abrir);
  el.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") abrir(event); });
}
function publicProfileSelectTab(tab) {
  publicProfileTab = tab;
  pp("tab-posts").setAttribute("aria-pressed", String(tab === "posts"));
  pp("tab-about").setAttribute("aria-pressed", String(tab === "about"));
  pp("post-list").hidden = tab !== "posts";
  pp("about").hidden = tab !== "about";
  pp("more").hidden = tab !== "posts" || postsSalvos.filter(p => p.uid === publicProfileUid).length <= publicProfileLimit;
}
function publicProfileRender() {
  if (document.body.dataset.activePage !== "perfil-publico") return;
  const route = location.hash.slice(1);
  if (route !== publicProfileRoute) {
    publicProfileRoute = route; publicProfileUid = ""; publicProfileLimit = 6; publicProfileTab = "posts";
    publicProfileStatsKey = ""; publicProfileStatsVersion++; publicProfileStatsResult = null;
  }
  let uid = "";
  try {
    if (route.startsWith("perfil/uid/")) uid = decodeURIComponent(route.slice(11));
    else if (route.startsWith("perfil/")) {
      const username = decodeURIComponent(route.slice(7)).toLowerCase();
      for (const [id, perfil] of perfisUsuarios) if (normalizarUsername(perfil.username) === username) { uid = id; break; }
    }
  } catch (_) {}
  const blocked=ivBlocked(uid);
  const notice=document.getElementById('iv-blocked-profile');
  notice.hidden=!blocked;
  if(blocked){
    publicProfileUid=uid; if(followDialog.open)followDialog.close(); followResetView();
    pp('content').hidden=true; pp('status').hidden=true;
    pp('toolbar-name').textContent='Perfil indisponível';
    document.getElementById('iv-blocked-profile-text').textContent=ivBlockOut.has(uid)?'Você bloqueou '+obterNomePorUid(uid)+'.':'Este perfil está indisponível.';
    document.getElementById('iv-blocked-profile-unblock').hidden=!ivBlockOut.has(uid);
    window.ivStoriesSyncProfile?.();return;
  }
  const profileBlock=document.getElementById('iv-block-profile');
  profileBlock.hidden=!auth.currentUser||!uid||uid===auth.currentUser.uid;
  profileBlock.disabled=!ivBlockReady||ivBlockBusy;
  const perfil = obterPerfil(uid);
  const privateLocked=ivIsPrivate(uid)&&!ivPrivacyAllowed(uid);
  const posts = uid&&!privateLocked ? postsSalvos.filter(p => p.uid === uid) : [];
  if (!perfil && !posts.length) {
    publicProfileUid = ""; followSyncView(); window.ivStoriesSyncProfile?.();
    pp("content").hidden = true; pp("status").hidden = false; pp("toolbar-name").textContent = "Perfil público";
    pp("status").textContent = !publicProfileUsersReady || (!postsCarregados && !publicProfilePostsError) ? "Carregando perfil…" : publicProfileUsersError || publicProfilePostsError ? "Não foi possível carregar este perfil. Tente novamente mais tarde." : "Este perfil não está disponível.";
    return;
  }
  publicProfileUid = uid;
  followSyncView();
  pp("status").hidden = true; pp("content").hidden = false;
  const nome = obterNomePorUid(uid, posts[0]?.autor || "Usuário");
  pp("name").textContent = nome;
  const handle = obterUsernamePorUid(uid, "");
  pp("handle").textContent = handle ? `@${handle}` : "Membro da comunidade";
  pp("toolbar-name").textContent = handle ? `@${handle}` : "Perfil público";
  aplicarAvatar(pp("avatar"), uid, nome);
  window.ivStoriesSyncProfile?.();
  ivRenderDetails("public",perfil); ivShowCover("public",uid,perfil?.capaVersao);
  pp("verified").replaceChildren(); if (uidEhAdminPublico(uid)) pp("verified").append(criarSeloVerificado());
  const membro = perfil?.criadoEm?.toDate?.();
  pp("member").hidden = !membro;
  pp("member").textContent = membro ? `Membro desde ${membro.toLocaleDateString("pt-BR", {month:"long",year:"numeric"})}` : "";
  pp("edit").hidden = auth.currentUser?.uid !== uid;
  pp("about-text").textContent = membro ? `Participa da comunidade Inovação Verde desde ${membro.toLocaleDateString("pt-BR", {month:"long",year:"numeric"})}.` : "Membro da comunidade Inovação Verde.";
  pp("posts").textContent = !privateLocked&&postsCarregados ? String(posts.length) : "—";
  pp("post-list").replaceChildren();
  if (!posts.length) {
    const vazio = document.createElement("p"); vazio.className = "public-profile-status";
    vazio.classList.toggle("iv-private-locked",privateLocked);
    vazio.textContent = privateLocked ? "🔒 Esta conta é privada. Somente seguidores autorizados podem ver o conteúdo." : postsCarregados ? "Ainda não há publicações neste perfil." : publicProfilePostsError ? "Não foi possível carregar as publicações." : "Carregando publicações…";
    pp("post-list").append(vazio);
  }
  for (const post of posts.slice(0,publicProfileLimit)) {
    const link = document.createElement("a"); link.className = "public-profile-post"; link.href = `#post-${post.id}`;
    const meta = document.createElement("small"); meta.textContent = tempoRelativo(post.criadoEm);
    const titulo = document.createElement("h3"); titulo.textContent = post.titulo || "Publicação";
    const texto = document.createElement("p"); texto.textContent = post.texto || "";
    const copy = document.createElement("div"); copy.className = "ig-tile-copy"; copy.append(titulo,texto,meta);
    if (post.imagem) { const img = document.createElement("img"); img.src = post.imagem; img.alt = ""; img.loading = "lazy"; link.classList.add("ig-tile-image"); link.append(img); marcarCarrosselPerfil(link,post); }
    link.append(copy); link.setAttribute("aria-label", `Abrir publicação: ${post.titulo || "Publicação"}`);
    const rodape = document.createElement("div"); rodape.className = "public-profile-post-footer";
    const info = document.createElement("small"); info.dataset.publicProfilePost = post.id;
    const ver = document.createElement("small"); ver.textContent = "Abrir publicação →"; rodape.append(info,ver); link.append(rodape);
    link.addEventListener("click", event => { if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return; event.preventDefault(); window.showPage?.(`post-${post.id}`); });
    pp("post-list").append(link);
  }
  publicProfileSelectTab(publicProfileTab);
  if(privateLocked){publicProfileStatsVersion++;publicProfileStatsKey="";publicProfileStatsResult=null;pp("likes").textContent="—";pp("comments").textContent="—";pp("stats-status").textContent="Conta privada";}else publicProfileLoadStats(uid,posts);
}
function publicProfileDisplayStats() {
  const r = publicProfileStatsResult;
  pp("likes").textContent = r?.likes ?? "—"; pp("comments").textContent = r?.comments ?? "—";
  pp("stats-status").textContent = r ? (r.incomplete ? "Algumas estatísticas não estão disponíveis." : "") : "Carregando estatísticas…";
  pp("stats-status").hidden = !pp("stats-status").textContent;
  pp("post-list").querySelectorAll("[data-public-profile-post]").forEach(el => {
    const stat = r?.byPost.get(el.dataset.publicProfilePost);
    el.textContent = stat ? `${stat.likes ?? "—"} curtidas · ${stat.comments ?? "—"} comentários` : "";
  });
}
async function publicProfileLoadStats(uid,posts) {
  if (!postsCarregados) { publicProfileDisplayStats(); return; }
  const key = JSON.stringify([uid,...posts.map(p=>p.id)]);
  if (key === publicProfileStatsKey) { publicProfileDisplayStats(); return; }
  publicProfileStatsKey = key; publicProfileStatsResult = null; publicProfileDisplayStats();
  const version = ++publicProfileStatsVersion;
  const valid = () => version === publicProfileStatsVersion && document.body.dataset.activePage === "perfil-publico";
  let likes = 0, comments = 0, likesOk = true, commentsOk = true; const byPost = new Map();
  for (const post of posts) {
    if (!valid()) return;
    let l = null, c = null;
    const cached = estatisticasPosts.get(post.id);
    if (cached?.publicLikesReady) l = cached.likes;
    else try { const snap = await getDocs(collection(db,"posts",post.id,"reacoes")); l = snap.docs.filter(d=>d.data().tipo === "like").length; } catch (_) {}
    if (!valid()) return;
    if (cached?.publicCommentsReady) c = cached.comentarios;
    else try {
      const snap = await getDocs(collection(db,"posts",post.id,"comentarios")); let count = snap.size;
      for (const item of snap.docs) { if (!valid()) return; count += (await getDocs(collection(db,"posts",post.id,"comentarios",item.id,"respostas"))).size; }
      c = count;
    } catch (_) {}
    if (l === null) likesOk = false; else likes += l;
    if (c === null) commentsOk = false; else comments += c;
    byPost.set(post.id,{likes:l,comments:c});
  }
  if (!valid()) return;
  publicProfileStatsResult = {likes:likesOk?likes:null,comments:commentsOk?comments:null,incomplete:!likesOk||!commentsOk,byPost};
  publicProfileDisplayStats();
}
pp("back").addEventListener("click", () => { if (history.state?.ivProfileFromFeed) history.back(); else window.showPage?.("comunidade"); });
pp("tab-posts").addEventListener("click",()=>publicProfileSelectTab("posts"));
pp("tab-about").addEventListener("click",()=>publicProfileSelectTab("about"));
pp("more").addEventListener("click",()=>{publicProfileLimit+=6;publicProfileRender();});
pp("edit").addEventListener("click",()=>{ if (auth.currentUser?.uid !== publicProfileUid) return; window.showPage?.("perfil"); abrirEditorPerfil(); });
pp("share").addEventListener("click",async()=>{
  if (!publicProfileUid) return;
  const url = new URL(location.href); url.hash = publicProfileLink(publicProfileUid);
  try { if (navigator.share) { await navigator.share({title:`${pp("name").textContent} | Inovação Verde`,url:url.href}); return; }
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url.href); mostrarMensagem("Link do perfil copiado."); return; }
  } catch (erro) { if (erro.name === "AbortError") return; }
  window.prompt("Copie o link do perfil:",url.href);
});
document.addEventListener("site:pagechange",event=>{
  if (event.detail.page === "perfil-publico") publicProfileRender();
  else { publicProfileStatsVersion++; publicProfileStatsKey="";publicProfileRoute="";publicProfileStatsResult=null; }
});

// Seguidores: relações públicas sem dados privados; notificações separadas.
const followOwn = new Set();
let followOwnReady = false, followOwnError = false, followOwner = "", followStopOwn = null;
let followViewUid = "", followViewEpoch = 0, followStopView = [], followIn = null, followOut = null, followViewError = false;
const followBusy = new Set();
const followDialog = document.getElementById("follow-dialog");
const followSearch = document.getElementById("follow-search");
let followTab = "followers", followDialogUid = "";
const followAction = document.getElementById("follow-action");
function followEdgeId(actor, target) { return `${actor}~${target}`; }
function followQuery(field, uid) { return query(collection(db,"seguidores"),where(field,"==",uid)); }
function followSet(snapshot, field) { return new Set(snapshot.docs.map(d=>d.data()[field]).filter(x=>typeof x === "string")); }
function followResetFeed() {
  if (ordenacaoAtual !== "seguindo") return;
  ordenacaoAtual = "recentes";
  document.querySelectorAll(".filtro-post").forEach(b=>{const on=b.dataset.order==="recentes";b.classList.toggle("ativo",on);b.setAttribute("aria-pressed",String(on));});
}
function followStartOwn(user) {
  followStopOwn?.(); followStopOwn=null; followOwn.clear(); followOwner=user?.uid||"";
  followOwnReady=false; followOwnError=false;
  if(followDialog.open)followDialog.close();
  followResetView();
  if (!user) { followResetFeed(); atualizarFiltrosFeed(); followSyncView(); return; }
  const uid=user.uid;
  followStopOwn=onSnapshot(followQuery("seguidorUid",uid), {includeMetadataChanges:true}, snap=>{
    if(followOwner!==uid || auth.currentUser?.uid!==uid)return;
    followOwn.clear(); for(const target of followSet(snap,"seguidoUid"))followOwn.add(target);
    followOwnReady=!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites; followOwnError=false;
    ivPrivacyRefresh(); atualizarFiltrosFeed(); followRender();
  },()=>{if(followOwner!==uid)return; followOwnReady=false; followOwnError=true; followOwn.clear(); ivPrivacyRefresh(); atualizarFiltrosFeed(); followRender();});
  followSyncView(); atualizarFiltrosFeed();
}
function followResetView() {
  followViewEpoch++; followStopView.forEach(stop=>stop()); followStopView=[];
  followViewUid="";followIn=null;followOut=null;followViewError=false;
}
function followSyncView() {
  const page=document.body.dataset.activePage;
  const uid=page==="perfil-publico"&&!ivBlocked(publicProfileUid)?publicProfileUid:page==="perfil"?auth.currentUser?.uid||"":"";
  if(uid===followViewUid){followRender();return;}
  if(followDialog.open)followDialog.close();
  followResetView(); followViewUid=uid;
  if(!uid){followRender();return;}
  const epoch=followViewEpoch;
  const listen=(field,other,save)=>onSnapshot(followQuery(field,uid),snap=>{
    if(epoch!==followViewEpoch)return;
    save(followSet(snap,other));followRender();
  },()=>{if(epoch!==followViewEpoch)return;followViewError=true;save(null);followRender();});
  followStopView.push(listen("seguidoUid","seguidorUid",v=>followIn=v));
  if(uid!==followOwner)followStopView.push(listen("seguidorUid","seguidoUid",v=>followOut=v));
  followRender();
}
function followOutSet(){return followViewUid===followOwner ? (followOwnReady?followOwn:null):followOut;}
function followButtonState(button,uid){
  const mine=auth.currentUser?.uid;
  button.hidden=!uid||uid===mine||ivBlocked(uid);
  const isFollowing=mine===followOwner&&followOwn.has(uid);
  const pending=mine&&ivRequests.uid===mine&&ivRequests.out.has(uid)&&!isFollowing;
  button.textContent=followBusy.has(uid)||ivRequests.busy.has('out:'+uid)?"Salvando…":isFollowing?"Seguindo":pending?"Solicitado":"Seguir";
  button.classList.toggle("is-following",isFollowing||Boolean(pending));
  button.setAttribute("aria-pressed",String(isFollowing||Boolean(pending)));
  button.title=pending?'Cancelar solicitação':ivIsPrivate(uid)&&!isFollowing?'Solicitar para seguir':'';
  button.disabled=followBusy.has(uid)||ivRequests.busy.has('out:'+uid)||Boolean(mine&&(mine!==followOwner||!followOwnReady||ivRequests.uid!==mine||!ivRequests.ready.out));
}
function followRender(){
  const publicPage=document.body.dataset.activePage==="perfil-publico";
  const prefix=publicPage?"public":"private";
  const sets=[followIn,followOutSet()];
  ["followers","following"].forEach((key,i)=>{
    const b=document.getElementById(`${prefix}-${key}`);
    b.querySelector("strong").textContent=sets[i]?String(sets[i].size):"—";
    b.disabled=!followViewUid||!sets[i];
  });
  const status=document.getElementById(`${prefix}-follow-status`);
  status.textContent=followViewError||(followViewUid===followOwner&&followOwnError)?"Não foi possível carregar as conexões.":followViewUid&&sets.some(v=>!v)?"Carregando conexões…":"";
  followButtonState(followAction,publicPage?followViewUid:"");
  if(publicPage&&auth.currentUser&&followOwnError)status.textContent="Não foi possível carregar quem você segue. Confira as permissões do Firebase.";
  followRenderDialog();
  ivSearchFollowState();
  ivCommentSyncDialog(dialogComentarios);
}
function followRenderDialog(){
  if(!followDialog.open||followDialogUid!==followViewUid)return;
  const list=document.getElementById("follow-dialog-list");
  list.replaceChildren();
  const set=followTab==="followers"?followIn:followOutSet();
  const term=normalizarBuscaFeed(followSearch.value).replace(/@/g,"").trim();
  if(!set){list.textContent="Não foi possível carregar a lista.";return;}
  const ids=[...set].filter(uid=>!ivBlocked(uid)&&normalizarBuscaFeed(`${obterNomePorUid(uid)} ${obterUsernamePorUid(uid)}`).includes(term)).sort((a,b)=>obterNomePorUid(a).localeCompare(obterNomePorUid(b),"pt-BR"));
  if(!ids.length){list.textContent=term?"Nenhuma pessoa encontrada.":"Nenhuma pessoa nesta lista ainda.";return;}
  for(const uid of ids){
    const row=document.createElement("div");row.className="follow-person";
    const link=document.createElement("button");link.type="button";link.className="follow-person-link";
    const avatar=document.createElement("span");avatar.className="follow-avatar";aplicarAvatar(avatar,uid);
    const text=document.createElement("span"),name=document.createElement("strong"),handle=document.createElement("small");
    name.textContent=obterNomePorUid(uid); const username=obterUsernamePorUid(uid);handle.textContent=username?`@${username}`:"Membro da comunidade";
    text.append(name,handle);link.append(avatar,text);
    link.addEventListener("click",()=>{followDialog.close();window.showPage?.(publicProfileLink(uid));});
    const button=document.createElement("button");button.type="button";button.className="public-profile-button follow-primary";followButtonState(button,uid);
    button.addEventListener("click",()=>followToggle(uid));row.append(link,button);list.append(row);
  }
}
function followOpenList(tab){
  if(!followViewUid)return;
  followDialogUid=followViewUid;followSearch.value="";
  document.getElementById("follow-dialog-title").textContent=obterNomePorUid(followViewUid,"Conexões");
  if(!followDialog.open)followDialog.showModal();followSelectTab(tab);
}
function followSelectTab(tab){followTab=tab;document.querySelectorAll("[data-follow-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.followTab===tab)));followRenderDialog();}
async function followToggle(target){
  const actor=auth.currentUser?.uid;
  if(!actor){if(followDialog.open)followDialog.close();abrirJanelaAuth("login","Entre para seguir pessoas da comunidade.");return;}
  if(!target||ivBlocked(target)||target===actor||actor!==followOwner||!followOwnReady||followBusy.has(target))return;
  if(ivRequests.uid!==actor||!ivRequests.ready.out)return;
  if(!followOwn.has(target)&&!ivRequests.out.has(target)&&!ivModCanInteract())return;
  if(!followOwn.has(target)&&(ivRequests.out.has(target)||ivIsPrivate(target))){
    if(ivRequests.out.has(target)){if(confirm('Cancelar a solicitação para seguir '+obterNomePorUid(target)+'?'))await ivRequestAction('out',target,'cancel');}
    else await ivRequestAction('out',target,'send');
    return;
  }
  followBusy.add(target);followRender();
  const edge=doc(db,"seguidores",followEdgeId(actor,target));
  const wasFollowing=followOwn.has(target);
  try {
    if(wasFollowing)await deleteDoc(edge);
    else {
      const batch=writeBatch(db);
      batch.set(edge,{seguidorUid:actor,seguidoUid:target,criadoEm:serverTimestamp()});
      batch.set(doc(db,"notificacoesSeguidores",target,"itens",actor),{destinatarioUid:target,atorUid:actor,tipo:"novo_seguidor",lida:false,criadoEm:serverTimestamp()});
      await ivSpamCommit(batch,actor,"follow",edge);
    }
  } catch(error){
    console.error("Erro ao alterar conexão:",error.code);
    const msg=error.ivSpamError?"Não foi possível alterar a conexão. "+error.message:error.code==="permission-denied"?"Não foi possível alterar a conexão. Verifique as regras do Firebase ou atualize a página.":"Não foi possível alterar a conexão. Confira a internet e tente novamente.";
    const status=document.getElementById(document.body.dataset.activePage==="perfil-publico"?"public-follow-status":"private-follow-status");
    if(document.getElementById("iv-search-dialog")?.open) document.getElementById("iv-search-notice").textContent=msg;
    if(followDialog.open){const notice=document.createElement("p");notice.className="follow-status";notice.setAttribute("role","alert");notice.textContent=msg;document.getElementById("follow-dialog-list").prepend(notice);}
    else status.textContent=msg;
    window.setTimeout(()=>{if(status.textContent===msg)status.textContent="";},7000);
  } finally {followBusy.delete(target);const lastStatus=document.getElementById(document.body.dataset.activePage==="perfil-publico"?"public-follow-status":"private-follow-status");const previous=lastStatus.textContent;const alert=followDialog.querySelector('[role="alert"]')?.textContent;followRender();if(previous.startsWith("Não foi possível alterar"))lastStatus.textContent=previous;if(alert&&followDialog.open){const p=document.createElement("p");p.setAttribute("role","alert");p.className="follow-status";p.textContent=alert;document.getElementById("follow-dialog-list").prepend(p);}}
}
followAction.addEventListener("click",()=>followToggle(followViewUid));
document.querySelectorAll("[data-follow-list]").forEach(b=>b.addEventListener("click",()=>followOpenList(b.dataset.followList)));
document.querySelectorAll("[data-follow-tab]").forEach(b=>b.addEventListener("click",()=>followSelectTab(b.dataset.followTab)));
followSearch.addEventListener("input",followRenderDialog);
document.getElementById("follow-dialog-close").addEventListener("click",()=>followDialog.close());
followDialog.addEventListener("click",e=>{if(e.target===followDialog){const r=followDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)followDialog.close();}});
document.addEventListener("site:pagechange",followSyncView);
publicProfileRender(); followSyncView();

// Central de configurações: somente controles realmente disponíveis são acionáveis.
function ivSettingsIdentity(user, name='', username='', photo='') {
  const $ = id => document.getElementById(id);
  $('iv-settings-body').hidden = !user;
  $('iv-settings-gate').hidden = Boolean(user);
  $('iv-settings-gate').textContent = user ? '' : 'Entre na sua conta para acessar as configurações.';
  $('iv-settings-name').textContent = user ? name : '';
  $('iv-settings-handle').textContent = user && username ? '@'+username : '';
  $('iv-settings-fullname').textContent = user ? name : '';
  $('iv-settings-username').textContent = user && username ? '@'+username : '';
  $('perfil-email').textContent = user ? user.email || '' : '';
  $('iv-settings-error').textContent = '';
  ivSecIdentity(user);
  ivMentionSettingsSync(user);
  ivCommentSettingsSync(user);
  ivPrivateSettingsSync(user);
  if (user) definirImagemOuInicial($('iv-settings-avatar-img'), $('iv-settings-avatar-initial'), photo, name);
  else { $('iv-settings-avatar-img').hidden = true; $('iv-settings-avatar-img').removeAttribute('src'); $('iv-settings-avatar-initial').hidden = false; $('iv-settings-avatar-initial').textContent = 'U'; $('perfil-admin').hidden = true; }
}
function ivSettingsThemeSync(){
  const theme = window.ivGetThemePreference?.() || 'system';
  document.querySelectorAll('[name="iv-settings-theme"]').forEach(input => input.checked = input.value === theme);
}
function ivSettingsRoute(event){
  if(event.detail.page !== 'configuracoes') return;
  const route = event.detail.route || location.hash.slice(1);
  const panels = [...document.querySelectorAll('[data-iv-settings-panel]')];
  const name = route.split('/')[1] || '';
  const selected = panels.some(p=>p.dataset.ivSettingsPanel===name) ? name : '';
  const root = document.getElementById('configuracoes');
  root.dataset.settingsDetail = selected ? 'true' : 'false';
  panels.forEach(p=>p.hidden = p.dataset.ivSettingsPanel !== (selected || 'conta'));
  document.querySelectorAll('[data-iv-settings-route]').forEach(b=>{if(b.dataset.ivSettingsRoute===(selected||'conta')) b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  const back=document.getElementById('iv-settings-back');
  back.setAttribute('aria-label', selected ? 'Voltar às configurações' : 'Voltar ao perfil');
  ivSettingsThemeSync();
  if(authResolvido && !auth.currentUser) ivSettingsIdentity(null);
  if(selected === 'atividade' && auth.currentUser) atualizarAtividadesPerfil(true);
}
function ivSettingsNavigate(route){
  const before=location.hash;
  if(window.showPage?.(route)===false)return;
  if(location.hash!==before)history.replaceState({...history.state,ivSettingsBack:before},'',location.href);
}
document.getElementById('ig-account-toggle').addEventListener('click',()=>ivSettingsNavigate('configuracoes'));
document.getElementById('iv-settings-back').addEventListener('click',()=>{
  const detail=document.getElementById('configuracoes').dataset.settingsDetail==='true';
  const dest=detail?'configuracoes':'perfil';
  if(history.state?.ivSettingsBack==='#'+dest) history.back();
  else {history.replaceState(null,'','#'+dest);window.showPage?.(dest,false);}
});
document.querySelectorAll('[data-iv-settings-route]').forEach(b=>b.addEventListener('click',()=>ivSettingsNavigate('configuracoes/'+b.dataset.ivSettingsRoute)));
document.getElementById('iv-settings-edit').addEventListener('click',()=>{if(!auth.currentUser)return;window.showPage?.('perfil');window.abrirEditorPerfil?.();});
document.getElementById('iv-settings-saved').addEventListener('click',()=>{
  if(!auth.currentUser)return;
  window.showPage?.('comunidade'); limparBuscaFeed(); temaFeed=''; followResetFeed(); soSalvos=true; atualizarFiltrosFeed();
});
document.getElementById('iv-settings-notifications').addEventListener('click',event=>{event.stopPropagation();if(auth.currentUser && document.getElementById('notificacoes-painel')?.hidden) document.getElementById('notificacoes-botao')?.click();});
document.querySelectorAll('[name="iv-settings-theme"]').forEach(input=>input.addEventListener('change',()=>{if(input.checked)window.ivSetThemePreference?.(input.value);}));
document.addEventListener('site:themepreference',ivSettingsThemeSync);
document.addEventListener('site:pagechange',ivSettingsRoute);

// Credential changes: Firebase Auth only. Never store passwords in Firestore/localStorage.
const ivSec = {
  uid: null, email: '', generation: 0, busy: false, mode: '',
  forms: {password:document.getElementById('iv-sec-password'),email:document.getElementById('iv-sec-email')},
  options:document.getElementById('iv-sec-options'),status:document.getElementById('iv-sec-status')
};
function ivSecMessage(message='',error=false){
  ivSec.status.textContent=message;
  ivSec.status.hidden=!message;
  ivSec.status.dataset.error=String(error);
}
function ivSecClear(form){
  form.reset();
  form.querySelectorAll('input[data-iv-sec-show]').forEach(x=>x.checked=false);
  form.querySelectorAll('input[name="current"],input[name="confirm"],#iv-sec-password input[name="next"]').forEach(x=>x.type='password');
  form.elements.namedItem('username').value=ivSec.email;
}
function ivSecReset(){
  ivSec.generation++;
  ivSec.mode='';
  Object.values(ivSec.forms).forEach(form=>{ivSecClear(form);form.hidden=true;});
  ivSec.options.hidden=false;
  ivSecMessage();
}
function ivSecIdentity(user){
  const uid=user?.uid||null,email=user?.email||'';
  if(uid!==ivSec.uid||email!==ivSec.email){ivSec.uid=uid;ivSec.email=email;ivSecReset();}
  const admin=ADMIN_EMAILS.has(email.toLowerCase());
  const available=Boolean(user&&email&&user.providerData.some(p=>p.providerId==='password'));
  document.getElementById('iv-sec-current-email').textContent=email;
  document.getElementById('iv-sec-email-option').hidden=admin||!available;
  document.getElementById('iv-sec-go-email').hidden=admin||!available;
  document.getElementById('iv-sec-admin-note').hidden=!admin;
  document.querySelector('[data-iv-sec-open="password"]').hidden=!available;
}
function ivSecOpen(mode){
  if(!auth.currentUser||ivSec.busy||!ivSec.forms[mode]||document.querySelector(`[data-iv-sec-open="${mode}"]`).hidden)return;
  ivSecReset();ivSec.mode=mode;ivSec.options.hidden=true;
  const form=ivSec.forms[mode];form.hidden=false;
  form.querySelector('input:not(.iv-sec-autofill)').focus({preventScroll:true});
}
function ivSecError(error){
  return ({
    'auth/invalid-credential':'Senha atual incorreta ou sessão inválida. Confira os dados.',
    'auth/wrong-password':'Senha atual incorreta.',
    'auth/user-mismatch':'A sessão mudou. Entre novamente.',
    'auth/requires-recent-login':'Entre novamente para continuar.',
    'auth/user-token-expired':'Sua sessão expirou. Entre novamente.',
    'auth/user-disabled':'Esta conta está desativada.',
    'auth/email-already-in-use':'Não foi possível usar este endereço. Escolha outro e-mail.',
    'auth/invalid-email':'Informe um e-mail válido.',
    'auth/weak-password':'Escolha uma senha mais forte.',
    'auth/password-does-not-meet-requirements':'A senha não atende aos requisitos de segurança.',
    'auth/too-many-requests':'Muitas tentativas. Tente novamente mais tarde.',
    'auth/network-request-failed':'Falha de conexão. Tente novamente.',
    'auth/operation-not-allowed':'Esta operação não está disponível na configuração atual do Firebase.'
  })[error?.code]||'Não foi possível concluir a operação. Tente novamente.';
}
async function ivSecSubmit(event,mode){
  event.preventDefault();
  const form=ivSec.forms[mode],user=auth.currentUser;
  if(ivSec.busy||!user||ivSec.mode!==mode||!user.email||!user.providerData.some(p=>p.providerId==='password')||!form.reportValidity())return;
  const current=form.elements.namedItem('current').value;
  const next=mode==='email'?form.elements.namedItem('next').value.trim():form.elements.namedItem('next').value;
  if(mode==='password'){
    if(next.length<8){ivSecMessage('A nova senha precisa ter pelo menos 8 caracteres.',true);return;}
    if(next!==form.elements.namedItem('confirm').value){ivSecMessage('As novas senhas não coincidem.',true);return;}
    if(current===next){ivSecMessage('Escolha uma senha diferente da atual.',true);return;}
  }else{
    if(ADMIN_EMAILS.has(user.email.toLowerCase())||ADMIN_EMAILS.has(next.toLowerCase())){ivSecMessage('Este endereço é reservado.',true);return;}
    if(next.toLowerCase()===user.email.toLowerCase()){ivSecMessage('Informe um endereço diferente do atual.',true);return;}
  }
  const generation=ivSec.generation,uid=user.uid;
  const valid=()=>ivSec.generation===generation&&auth.currentUser?.uid===uid&&ivSec.mode===mode;
  ivSec.busy=true;
  const buttons=[...form.querySelectorAll('button')],fields=[...form.querySelectorAll('input')];
  buttons.forEach(b=>b.disabled=true);fields.forEach(b=>b.disabled=true);
  ivSecMessage('Confirmando sua identidade…');
  try{
    await reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email,current));
    if(!valid())return;
    ivSecMessage(mode==='password'?'Salvando nova senha…':'Enviando link de confirmação…');
    if(mode==='password')await updatePassword(user,next);
    else await verifyBeforeUpdateEmail(user,next);
    if(!valid())return;
    ivSecReset();
    ivSecMessage(mode==='password'?'Senha alterada com sucesso.':'Link enviado ao novo e-mail. Confirme a alteração e depois saia e entre novamente usando o novo endereço.');
  }catch(error){if(valid()){ivSecClear(form);ivSecMessage(ivSecError(error),true);}}
  finally{ivSec.busy=false;buttons.forEach(b=>b.disabled=false);fields.forEach(b=>b.disabled=false);}
}
Object.entries(ivSec.forms).forEach(([mode,form])=>{
  form.addEventListener('submit',event=>ivSecSubmit(event,mode));
  form.querySelector('[data-iv-sec-cancel]').addEventListener('click',ivSecReset);
  form.querySelector('[data-iv-sec-show]').addEventListener('change',event=>{
    form.querySelectorAll('input[name="current"],input[name="confirm"],#iv-sec-password input[name="next"]').forEach(input=>input.type=event.target.checked?'text':'password');
  });
});
document.querySelectorAll('[data-iv-sec-open]').forEach(button=>button.addEventListener('click',()=>ivSecOpen(button.dataset.ivSecOpen)));
document.getElementById('iv-sec-go-email').addEventListener('click',()=>{ivSettingsNavigate('configuracoes/seguranca');ivSecOpen('email');});
document.addEventListener('site:pagechange',event=>{if(event.detail.route!=='configuracoes/seguranca')ivSecReset();});



// Menções: reutiliza perfis públicos já carregados; nenhuma busca por tecla no Firestore.
function tokensMencao(texto) {
  const re = /(^|[^a-z0-9._@-])@([a-z0-9._-]{3,24})(?![a-z0-9._@-])/gi;
  return Array.from(String(texto || "").matchAll(re), m => ({
    inicio: m.index + m[1].length, fim: m.index + m[0].length,
    handle: m[2].toLowerCase(), literal: "@" + m[2]
  }));
}
function perfisPorHandle(incluirBloqueados=false) {
  const mapa = new Map();
  for (const [uid, perfil] of perfisUsuarios) {
    if(!incluirBloqueados&&ivBlocked(uid))continue;
    const handle = normalizarUsername(perfil.username);
    if (usernameValido(handle)) mapa.set(handle, {uid, handle, nome: perfil.nome || handle, mentionPolicy:ivMentionPolicy(perfil)});
  }
  return mapa;
}
function renderMencoes(elemento, texto) {
  texto = String(texto || "");
  const mapa = perfisPorHandle();
  let inicio = 0;
  const tokens = [...tokensMencao(texto),...tokensHashtag(texto)].sort((a,b)=>a.inicio-b.inicio);
  for (const token of tokens) {
    if(token.inicio<inicio)continue;
    if(token.tag){
      elemento.append(document.createTextNode(texto.slice(inicio,token.inicio)));
      const link=document.createElement("a");link.className="iv-hashtag-link";link.href=`#hashtag/${encodeURIComponent(token.tag)}`;link.textContent=token.literal;
      link.addEventListener("click",event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();event.stopPropagation();abrirHashtag(token.tag);});
      elemento.append(link);inicio=token.fim;continue;
    }
    const perfil = mapa.get(token.handle);
    if (!perfil) continue;
    elemento.append(document.createTextNode(texto.slice(inicio, token.inicio)));
    const link = document.createElement("a");
    link.className = "iv-mention-link";
    link.href = "#" + publicProfileLink(perfil.uid);
    link.textContent = token.literal;
    publicProfileTrigger(link, perfil.uid);
    link.setAttribute("aria-label", `Abrir perfil de @${perfil.handle}`);
    elemento.append(link);
    inicio = token.fim;
  }
  elemento.append(document.createTextNode(texto.slice(inicio)));
}
function alvoMencao(input) {
  if (input.selectionStart !== input.selectionEnd) return null;
  const pos = input.selectionStart;
  const antes = input.value.slice(0,pos);
  const match = /(^|[^a-z0-9._@-])@([a-z0-9._-]{0,24})$/i.exec(antes);
  if (!match) return null;
  const resto = /^[a-z0-9._-]*/i.exec(input.value.slice(pos))[0];
  return {inicio: pos - match[2].length - 1, fim: pos + resto.length, busca: match[2].toLowerCase()};
}
function alvoHashtag(input) {
  if(input.selectionStart!==input.selectionEnd)return null;
  const pos=input.selectionStart;
  const match=/(?<![\p{L}\p{N}\p{M}_#@])#([\p{L}\p{N}\p{M}_]{0,50})$/u.exec(input.value.slice(0,pos));
  if(!match)return null;
  const resto=/^[\p{L}\p{N}\p{M}_]*/u.exec(input.value.slice(pos))[0];
  return {inicio:pos-match[0].length,fim:pos+resto.length,busca:normalizarHashtag(match[1]),tipo:"hashtag"};
}
function alvoSugestao(input){return alvoHashtag(input)||alvoMencao(input);}
function sugestoesHashtag(busca){
  const temas=["Sustentabilidade","Inovação","MeioAmbiente","Reciclagem","Empreendedorismo","EnergiaLimpa"];
  const tags=hashtagsOrdenadas();const existentes=new Set(tags.map(t=>t.tag));
  for(const tema of temas){const tag=normalizarHashtag(tema);if(!existentes.has(tag))tags.push({tag,literal:`#${tema}`,count:0});}
  return tags.filter(t=>normalizarBuscaFeed(t.tag).startsWith(normalizarBuscaFeed(busca))).slice(0,6);
}
let mencaoListaId = 0;
function instalarMencoes(input, { somenteMencoes = false } = {}) {
  const resolverAlvo = somenteMencoes ? alvoMencao : alvoSugestao;
  const lista = document.createElement("div");
  lista.className = "iv-mention-list";
  lista.id = `iv-mention-list-${++mencaoListaId}`;
  lista.setAttribute("role", "listbox");
  lista.setAttribute("aria-label", "Sugestões de usuários");
  lista.hidden = true;
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", lista.id);
  let opcoes = [], ativo = 0, suggestionEpoch=0;
  function fechar() {
    suggestionEpoch++; lista.hidden = true; lista.replaceChildren(); opcoes = [];
    input.removeAttribute("aria-activedescendant");
    input.setAttribute("aria-expanded", "false");
  }
  function selecionar(i) {
    const alvo = resolverAlvo(input), perfil = opcoes[i];
    if (!alvo || !perfil) return fechar();
    const sufixo = input.value.slice(alvo.fim);
    const insercao = `${perfil.tag?perfil.literal:`@${perfil.handle}`}${/^\s/.test(sufixo) ? "" : " "}`;
    if (input.maxLength >= 0 && input.value.length - (alvo.fim-alvo.inicio) + insercao.length > input.maxLength) return fechar();
    input.focus(); input.setRangeText(insercao, alvo.inicio, alvo.fim, "end");
    fechar(); input.dispatchEvent(new Event("input", {bubbles:true}));
    fechar();
  }
  function destacar() {
    Array.from(lista.children).forEach((el,i)=>el.setAttribute("aria-selected",String(i===ativo)));
    if (lista.children[ativo]) input.setAttribute("aria-activedescendant",lista.children[ativo].id);
  }
  async function atualizar() {
    const epoch=++suggestionEpoch;
    const alvo = resolverAlvo(input);
    if (!alvo || !auth.currentUser || input.disabled) return fechar();
    const busca = alvo.busca;
    lista.setAttribute("aria-label",alvo.tipo==="hashtag"?"Sugestões de hashtags":"Sugestões de usuários");
    const actor=auth.currentUser.uid;
    lista.hidden=true;lista.replaceChildren();opcoes=[];input.removeAttribute("aria-activedescendant");input.setAttribute("aria-expanded","false");
    if(alvo.tipo==="hashtag") opcoes=sugestoesHashtag(busca);
    else {
      const candidates=Array.from(perfisPorHandle().values()).filter(p=>p.handle.startsWith(busca)&&(p.uid===actor||p.mentionPolicy!=="ninguem"))
        .sort((a,b)=>a.handle.localeCompare(b.handle)).slice(0,6);
      // Check only restricted candidates, using a short-lived cache without blocking typing.
      const checked=await Promise.all(candidates.map(async p=>({p,allowed:p.uid===actor||p.mentionPolicy==="todos"||await ivMentionFollowCached(p.uid,actor)})));
      if(epoch!==suggestionEpoch||auth.currentUser?.uid!==actor||input.disabled)return;
      opcoes=checked.filter(x=>x.allowed&&!ivBlocked(x.p.uid)).map(x=>x.p);
    }
    if (!opcoes.length) return fechar();
    lista.replaceChildren(); ativo=0;
    opcoes.forEach((p,i)=>{
      const item = document.createElement("button"); item.type="button"; item.tabIndex=-1;
      item.className="iv-mention-option"; item.id=`${lista.id}-${i}`; item.setAttribute("role","option");
      const avatar = document.createElement("span"); avatar.className="iv-mention-avatar"; if(p.tag)avatar.textContent="#";else aplicarAvatar(avatar,p.uid,p.nome);
      const info = document.createElement("span"); info.className="iv-mention-info";
      const nome = document.createElement("strong"); nome.textContent=p.tag?p.literal:p.nome;
      const handle = document.createElement("small"); handle.textContent=p.tag?(p.count?`${p.count} ${p.count===1?"publicação":"publicações"}`:"Sugestão de assunto"):`@${p.handle}`;
      info.append(nome,handle); item.append(avatar,info);
      item.addEventListener("pointerdown", e=>e.preventDefault());
      item.addEventListener("click",()=>selecionar(i));
      lista.append(item);
    });
    lista.hidden=false; input.setAttribute("aria-expanded","true"); destacar();
  }
  input.addEventListener("input", atualizar);
  input.addEventListener("click", atualizar);
  input.addEventListener("blur", fechar);
  input.addEventListener("keydown", e=>{
    if (lista.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); ativo=(ativo+(e.key === "ArrowDown"?1:-1)+opcoes.length)%opcoes.length; destacar(); lista.children[ativo]?.scrollIntoView({block:"nearest"}); }
    else if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); selecionar(ativo); }
  });
  input.form?.addEventListener("submit", fechar);
  lista.ivClose = fechar;
  return lista;
}
postTitulo.after(instalarMencoes(postTitulo));
postTexto.after(instalarMencoes(postTexto));

// Intervalos validados pelo servidor. O registro não contém texto ou imagem.
const IV_SPAM_SECONDS=Object.freeze({post:30,comment:8,story:15,follow:5});
const ivSpamRecent=new Map(),ivSpamBusy=new Set();
function ivSpamError(message){const e=new Error(message);e.ivSpamError=true;return e;}
function ivSpamWait(seconds){return ivSpamError(`Aguarde ${Math.max(1,Math.ceil(seconds))} s antes de tentar novamente.`);}
function ivSpamNormalize(text){return String(text||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();}
async function ivSpamCommit(batch,uid,kind,source,duplicateText=''){
  if(auth.currentUser?.uid!==uid)throw new Error('Sua sessão mudou. Entre novamente.');
  const key=uid+':'+kind, seconds=IV_SPAM_SECONDS[kind], now=Date.now();
  const text=ivSpamNormalize(duplicateText),last=ivSpamRecent.get(key);
  const texts=new Map([...(last?.texts||[])].filter(([,t])=>now-t<120000));
  if(ivSpamBusy.has(key))throw ivSpamError('Aguarde o envio anterior terminar.');
  if(last&&now-last.time<seconds*1000)throw ivSpamWait((seconds*1000-now+last.time)/1000);
  if(text&&texts.has(text))throw ivSpamError('Você acabou de enviar esse mesmo conteúdo. Altere o texto ou aguarde 2 minutos.');
  ivSpamBusy.add(key);
  const rate=doc(db,'antiSpam',uid,'limits',kind);
  try{
    batch.set(rate,{at:serverTimestamp(),source:source.path});
    if(auth.currentUser?.uid!==uid)throw new Error('Sua sessão mudou. Entre novamente.');
    await batch.commit();
    if(auth.currentUser?.uid===uid){const time=Date.now();if(text)texts.set(text,time);ivSpamRecent.set(key,{time,texts});}
  }catch(error){
    if(error.code==='permission-denied'&&auth.currentUser?.uid===uid){
      let remaining=0;
      try{const snap=await getDocFromServer(rate);if(snap.exists())remaining=(snap.data().at.toMillis()+seconds*1000-Date.now())/1000;}catch{}
      if(remaining>0)throw ivSpamWait(Math.min(seconds,remaining));
    }
    throw error;
  }finally{ivSpamBusy.delete(key);}
}
onAuthStateChanged(auth,()=>ivSpamRecent.clear());

// A notificação só é criada junto com o conteúdo original. Até 2 destinatários em
// publicações e 1 em comentários/respostas, para respeitar o orçamento de regras.
async function criarComMencoes(referencia, dados, contexto) {
  const destinatarios = await ivMentionRecipients([dados.titulo,dados.texto],dados.uid,contexto.tipo === "post" ? 2 : 1);
  const ref = doc(referencia);
  const postId = contexto.tipo === "post" ? ref.id : contexto.postId;
  const comentarioId = contexto.tipo === "comentario" ? ref.id : contexto.comentarioId || "";
  const respostaId = contexto.tipo === "resposta" ? ref.id : "";
  const id = idNotificacao("mencao",postId,comentarioId,respostaId,dados.uid);
  const batch = writeBatch(db); batch.set(ref,dados);
  for (const destinatarioUid of destinatarios) {
    batch.set(doc(db,"notificacoes",destinatarioUid,"itens",id),{
      destinatarioUid, atorUid:dados.uid, tipo:"mencao", postId, comentarioId, respostaId,
      lida:false, criadoEm:serverTimestamp()
    });
  }
  const kind=contexto.tipo==="post"?"post":"comment";
  const duplicate=kind==="post"?(dados.imagem?"":JSON.stringify([dados.titulo,dados.texto])):dados.texto;
  await ivSpamCommit(batch,dados.uid,kind,ref,duplicate); return ref;
}

// Retorno ao feed sem alterar as demais funções.
document.getElementById("iv-hashtag-back").addEventListener("click",()=>{if(history.state?.ivSearchFromResult)history.back();else window.showPage?.("comunidade");});
if(document.body.dataset.activePage==="comunidade")sincronizarRotaHashtag();

// Pesquisa integrada: usa os caches de perfis e posts públicos já existentes.
const ivSearch = document.getElementById("iv-search-dialog");
const ivSearchInput = document.getElementById("iv-search-input");
let ivSearchTab = "people", ivSearchLimit = 24, ivSearchPrefix = "";
function ivSearchHistoryKey(){return `iv-search-history:${auth.currentUser?.uid || 'guest'}`;}
function ivSearchHistory(){try{const a=JSON.parse(localStorage.getItem(ivSearchHistoryKey())||'[]');return Array.isArray(a)?a.filter(x=>typeof x?.q==='string'&&['people','posts','tags'].includes(x.tab)).slice(0,8):[];}catch{return [];}}
function ivSearchSave(q=ivSearchInput.value.trim(),tab=ivSearchTab){if(!q)return;try{localStorage.setItem(ivSearchHistoryKey(),JSON.stringify([{q,tab},...ivSearchHistory().filter(x=>x.q.toLowerCase()!==q.toLowerCase()||x.tab!==tab)].slice(0,8)));}catch{}}
function ivSearchEl(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function ivSearchClose(){if(location.hash==='#buscar'){if(history.state?.ivSearchFrom)history.back();else{history.replaceState(null,'','#comunidade');window.showPage?.('comunidade',false,false);}}else if(ivSearch.open)ivSearch.close();}
function ivSearchOpen(){ivSearchInput.value='';ivSearchPrefix='';ivSearchTab='people';ivSearchLimit=24;document.getElementById('iv-search-notice').textContent='';window.showPage?.('buscar',true,false);if(location.hash==='#buscar')history.replaceState({...history.state,ivSearchFrom:true},'',location.href);}
function ivSearchRoute(){if(location.hash==='#buscar'&&document.body.dataset.activePage==='comunidade'){if(!ivSearch.open){ivSearch.showModal();ivSearch.scrollTop=0;}ivSearchRender();}else if(ivSearch.open)ivSearch.close();}
function ivSearchNavigate(route, fallback){ivSearchSave(ivSearchInput.value.trim()||fallback);ivSearch.close();window.showPage?.(route);if(route.startsWith('perfil/')&&document.body.dataset.activePage==='perfil-publico')history.replaceState({...history.state,ivProfileFromFeed:true},'',location.href);else if(route.startsWith('hashtag/'))history.replaceState({...history.state,ivSearchFromResult:true},'',location.href);}
function ivSearchSelect(tab){ivSearchTab=tab;ivSearchLimit=24;ivSearchRender();}
function ivSearchFollowState(){const dialog=document.getElementById('iv-search-dialog');if(!dialog?.open)return;dialog.querySelectorAll('[data-iv-search-follow]').forEach(b=>followButtonState(b,b.dataset.ivSearchFollow));}
function ivSearchPerson(uid){const row=ivSearchEl('div','iv-search-row follow-person');const link=ivSearchEl('button','follow-person-link');link.type='button';const avatar=ivSearchEl('span','follow-avatar');aplicarAvatar(avatar,uid);const info=ivSearchEl('span','iv-search-info'),name=obterNomePorUid(uid),handle=obterUsernamePorUid(uid);info.append(ivSearchEl('strong','',name),ivSearchEl('small','',handle?'@'+handle:'Membro da comunidade'));link.append(avatar,info);link.addEventListener('click',()=>ivSearchNavigate(publicProfileLink(uid),handle?'@'+handle:name));const button=ivSearchEl('button','public-profile-button follow-primary iv-search-follow');button.type='button';button.dataset.ivSearchFollow=uid;followButtonState(button,uid);button.addEventListener('click',()=>{document.getElementById('iv-search-notice').textContent='';followToggle(uid);});row.append(link,button);return row;}
function ivSearchItem(title,sub,route,fallback,kind,photo){const button=ivSearchEl('button','iv-search-row iv-search-item');button.type='button';const icon=ivSearchEl('span','iv-search-result-icon',kind==='tag'?'#':'▤');if(photo){const img=ivSearchEl('img');img.src=photo;img.alt='';img.loading='lazy';img.decoding='async';icon.replaceChildren(img);}const info=ivSearchEl('span','iv-search-info');info.append(ivSearchEl('strong','',title),ivSearchEl('small','',sub));button.append(icon,info,ivSearchEl('span','iv-search-chevron','›'));button.addEventListener('click',()=>ivSearchNavigate(route,fallback));return button;}
function ivSearchRender(){const dialog=document.getElementById('iv-search-dialog');if(!dialog?.open)return;const raw=ivSearchInput.value.trim(), term=normalizarBuscaFeed(raw.replace(/^[@#]/,'')).trim();const result=document.getElementById('iv-search-results'),heading=document.getElementById('iv-search-results-title'),more=document.getElementById('iv-search-more'),recent=document.getElementById('iv-search-recent'),historyList=document.getElementById('iv-search-history');document.getElementById('iv-search-clear').hidden=!raw;dialog.querySelectorAll('[data-iv-search-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ivSearchTab===ivSearchTab)));result.replaceChildren();historyList.replaceChildren();const historyItems=raw?[]:ivSearchHistory();recent.hidden=!historyItems.length;for(const entry of historyItems){const b=ivSearchEl('button','iv-search-history-item');b.type='button';b.append(ivSearchEl('span','','◷'),ivSearchEl('span','',entry.q));b.addEventListener('click',()=>{ivSearchInput.value=entry.q;ivSearchPrefix=entry.q[0];ivSearchSelect(entry.tab);});historyList.append(b);}
 let items=[],empty='',waiting=false,failed=false;
 if(ivSearchTab==='people'){
  waiting=!publicProfileUsersReady;failed=publicProfileUsersError;
  items=[...perfisUsuarios.keys()].filter(uid=>{if(ivBlocked(uid))return false;const name=normalizarBuscaFeed(obterNomePorUid(uid)),handle=normalizarBuscaFeed(obterUsernamePorUid(uid));return term?(raw.startsWith('@')?handle.includes(term):term.split(/\s+/).every(t=>(name+' '+handle).includes(t))):uid!==auth.currentUser?.uid&&!followOwn.has(uid);});
  const rank=uid=>{const h=normalizarBuscaFeed(obterUsernamePorUid(uid)),n=normalizarBuscaFeed(obterNomePorUid(uid));return h===term||n===term?0:h.startsWith(term)||n.startsWith(term)?1:2;};items.sort((a,b)=>rank(a)-rank(b)||obterNomePorUid(a).localeCompare(obterNomePorUid(b),'pt-BR'));
  heading.textContent=raw?'Pessoas encontradas':'Sugestões de pessoas';empty=raw?'Nenhuma pessoa encontrada.':'Nenhuma sugestão por enquanto.';
 }else if(ivSearchTab==='posts'){
  waiting=!postsCarregados;failed=publicProfilePostsError;items=raw?postsSalvos.filter(p=>!ivBlocked(p.uid)&&term.split(/\s+/).every(t=>normalizarBuscaFeed(`${p.titulo||''} ${p.texto||''} ${obterNomePorUid(p.uid,p.autor)} ${obterUsernamePorUid(p.uid)}`).includes(t))):[];heading.textContent='Publicações';empty=raw?'Nenhuma publicação encontrada.':'Digite algo para pesquisar publicações.';
 }else{
  waiting=!postsCarregados;failed=publicProfilePostsError;items=raw?hashtagsOrdenadas().filter(x=>normalizarBuscaFeed(x.tag).includes(term)):[];heading.textContent='Hashtags';empty=raw?'Nenhuma hashtag encontrada.':'Digite # e o nome de um assunto.';
 }
 if(!items.length){result.append(ivSearchEl('p','iv-search-empty',failed?'Não foi possível carregar os resultados.':waiting?'Carregando…':empty));}else{for(const item of items.slice(0,ivSearchLimit)){if(ivSearchTab==='people')result.append(ivSearchPerson(item));else if(ivSearchTab==='posts')result.append(ivSearchItem(item.titulo||'Publicação',`${obterNomePorUid(item.uid,item.autor)} · ${String(item.texto||'').slice(0,100)}`,`post-${item.id}`,item.titulo||'Publicação','post',fotosDoPost(item)[0]));else result.append(ivSearchItem(item.literal,`${item.count} ${item.count===1?'publicação':'publicações'}`,`hashtag/${encodeURIComponent(item.tag)}`,item.literal,'tag'));}}
 more.hidden=items.length<=ivSearchLimit;
}
for(const id of ['iv-search-open','mobile-feed-search-toggle'])document.getElementById(id).addEventListener('click',ivSearchOpen);
document.getElementById('iv-search-close').addEventListener('click',ivSearchClose);
ivSearch.addEventListener('cancel',e=>{e.preventDefault();ivSearchClose();});
ivSearch.addEventListener('click',e=>{if(e.target!==ivSearch)return;const r=ivSearch.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)ivSearchClose();});
ivSearchInput.addEventListener('input',()=>{const prefix=ivSearchInput.value.trim()[0]||'';if(prefix!==ivSearchPrefix){if(prefix==='@')ivSearchTab='people';if(prefix==='#')ivSearchTab='tags';ivSearchPrefix=prefix;}ivSearchLimit=24;ivSearchRender();});
document.getElementById('iv-search-form').addEventListener('submit',e=>{e.preventDefault();ivSearchSave();ivSearchInput.blur();ivSearchRender();});
document.getElementById('iv-search-clear').addEventListener('click',()=>{ivSearchInput.value='';ivSearchPrefix='';ivSearchLimit=24;ivSearchInput.focus();ivSearchRender();});
document.getElementById('iv-search-history-clear').addEventListener('click',()=>{try{localStorage.removeItem(ivSearchHistoryKey());}catch{}ivSearchRender();});
document.getElementById('iv-search-more').addEventListener('click',()=>{ivSearchLimit+=24;ivSearchRender();});
ivSearch.querySelectorAll('[data-iv-search-tab]').forEach(b=>b.addEventListener('click',()=>ivSearchSelect(b.dataset.ivSearchTab)));
document.addEventListener('site:pagechange',ivSearchRoute);
// Altura visível ao abrir o teclado no celular.
function ivSearchViewport(){if(ivSearch.open)ivSearch.style.setProperty('--iv-search-height',`${Math.floor(window.visualViewport?.height||innerHeight)}px`);}
window.visualViewport?.addEventListener('resize',ivSearchViewport,{passive:true});
ivSearch.addEventListener('focusin',ivSearchViewport);
ivSearchRoute();

// Stories: public metadata, lazy media, private per-viewer reactions.
(() => {
  const $ = id => document.getElementById(id);
  const editor=$('iv-story-editor'), viewer=$('iv-story-viewer'), menu=$('iv-create-menu'), shareMenu=$('iv-share-menu'), highlightPicker=$('iv-highlight-picker'), strip=$('ivs-strip');
  const colors=['#174f39','#369667','#212d49','#955648','#7760a5','#252525'];
  const positions=['centro','topo','baixo'];
  const DAY=86400000, DURATION=8500, MAX_MENTIONS=2;
  const storySubscriptions=new Map();let storySession="";
  let records=[], stop=null, loading=false, feedError='', cutoff=0, uidKey='', seen=new Set(), groups=[], groupIndex=0, storyIndex=0, current=null, serial=0, elapsed=0, lastFrame=0, raf=0, paused=false, held=false, ready=false, viewReady=false, liked=false, reactionBusy=false, ownerBusy=false, dialog=null;
  let reportBusy=false; const reportedStories=new Set();
  let highlightStop=null, highlightUid='', highlightSession='', highlightPage='', highlightRows=[], highlightBusy=false, highlightPanelSerial=0, highlightExisting=null;
  let sharedPost=null, shareCandidate=null;
  let kind='texto', color=colors[0], bold=true, position='centro', photo='', photoBusy=false, publishing=false, editorSerial=0;
  const el=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;};
  const btn=(cls,txt,fn)=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
  const active=s=>s?.createdAt?.toMillis?.()>Date.now()-DAY;
  const viewable=s=>!!s&&ivPrivacyAllowed(s.uid)&&(s.highlight===true||active(s));
  const key=()=>`iv-stories-seen:${auth.currentUser?.uid||'guest'}`;
  function loadSeen(){uidKey=key();try{seen=new Set(JSON.parse(localStorage.getItem(uidKey)||'[]').slice(-500));}catch{seen=new Set();}}
  function markSeen(id){seen.add(id);try{localStorage.setItem(uidKey,JSON.stringify([...seen].slice(-500)));}catch{}}
  function sortedGroups(){const map=new Map();for(const s of records.filter(s=>active(s)&&ivPrivacyAllowed(s.uid))){if(!map.has(s.uid))map.set(s.uid,[]);map.get(s.uid).push(s);}const out=[...map].map(([uid,items])=>({uid,items:items.sort((a,b)=>a.createdAt.toMillis()-b.createdAt.toMillis())}));return out.sort((a,b)=>Number(b.uid===auth.currentUser?.uid)-Number(a.uid===auth.currentUser?.uid)||Number(a.items.every(x=>seen.has(x.id)))-Number(b.items.every(x=>seen.has(x.id)))||b.items.at(-1).createdAt.toMillis()-a.items.at(-1).createdAt.toMillis());}
  function avatar(uid){const a=el('span','ivs-avatar');aplicarAvatar(a,uid,uid===auth.currentUser?.uid?auth.currentUser.displayName||'Você':'Usuário');return a;}
  function syncProfile(){for(const [node,uid] of [[document.querySelector('#perfil-conteudo .ig-profile-header .ig-avatar'),auth.currentUser?.uid],[$('public-profile-avatar'),publicProfileUid]]){if(!node)continue;const g=sortedGroups().find(x=>x.uid===uid);node.classList.toggle('ivs-profile-ring',!!g);node.classList.toggle('seen',!!g&&g.items.every(x=>seen.has(x.id)));if(g){node.setAttribute('role','button');node.setAttribute('tabindex','0');node.setAttribute('aria-label','Visualizar stories');node.removeAttribute('aria-hidden');node.onclick=()=>openViewer(uid);node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openViewer(uid);}};}else{node.removeAttribute('role');node.removeAttribute('tabindex');node.removeAttribute('aria-label');if(node.id==='public-profile-avatar')node.setAttribute('aria-hidden','true');node.onclick=null;node.onkeydown=null;}}}
  function highlightGroups(items){
    const map=new Map();
    for(const item of items){if(!map.has(item.title))map.set(item.title,[]);map.get(item.title).push({...item,highlight:true});}
    return [...map].map(([title,items])=>({title,items:items.sort((a,b)=>a.createdAt.toMillis()-b.createdAt.toMillis())})).sort((a,b)=>b.items.at(-1).createdAt.toMillis()-a.items.at(-1).createdAt.toMillis());
  }
  function renderHighlights(){
    const page=document.body.dataset.activePage;
    for(const [id,visible] of [['iv-own-highlights',page==='perfil'],['iv-public-highlights',page==='perfil-publico']]){
      const box=$(id), list=box.querySelector('.iv-highlights-strip');const own=!!highlightUid&&highlightUid===auth.currentUser?.uid;const scroll=list.scrollLeft;box.hidden=true;list.replaceChildren();if(!visible||!highlightUid||ivBlocked(highlightUid)||(!own&&!highlightRows.length))continue;
      if(own){const b=btn('iv-highlight-item iv-highlight-new','',openHighlightPicker);b.setAttribute('aria-label','Criar novo destaque');const plus=el('span','iv-highlight-circle','+');plus.setAttribute('aria-hidden','true');b.append(plus,el('span','iv-highlight-name','Novo'));list.append(b);}
      for(const g of highlightGroups(highlightRows)){
        const b=btn('iv-highlight-item','',()=>{if(dialog)return;groups=[{uid:highlightUid,items:g.items}];groupIndex=0;storyIndex=0;if(showDialog(viewer))loadStory();});
        b.setAttribute('aria-label',`${g.title}, ${g.items.length} stories`);
        const circle=el('span','iv-highlight-circle',g.title.slice(0,1).toLocaleUpperCase('pt-BR'));circle.setAttribute('aria-hidden','true');
        b.append(circle,el('span','iv-highlight-name',g.title));list.append(b);
      }
      box.querySelector('.iv-highlights-note').textContent=highlightRows.length===100?'Exibindo até 100 stories destacados.':'';box.hidden=false;list.scrollLeft=scroll;
    }
  }
  function openHighlightPicker(){
    const uid=auth.currentUser?.uid;if(!uid||uid!==highlightUid||dialog||!usuarioPodeInteragir())return;
    const list=$('iv-highlight-picker-list'), hint=$('iv-highlight-picker-hint'), create=$('iv-highlight-picker-create');
    list.replaceChildren();create.hidden=true;if(!showDialog(highlightPicker))return;
    hint.textContent='Carregando seus stories…';
    // Reutiliza a consulta indexada do feed; não baixa cópias das mídias.
    const own=records.filter(s=>s.uid===uid&&active(s)).sort((a,b)=>b.createdAt.toMillis()-a.createdAt.toMillis());
    if(!own.length){hint.textContent=loading?'Os stories estão carregando. Feche e tente novamente.':feedError?'Não foi possível carregar os stories. Tente novamente.':'Nenhum story ativo. Crie um story para adicioná-lo aos destaques.';create.hidden=loading||!!feedError;return;}
    hint.textContent='Escolha um story para visualizar e toque em Destacar.';
    own.forEach((s,i)=>{const b=btn('iv-highlight-picker-row','',()=>{
      if(dialog!==highlightPicker||auth.currentUser?.uid!==uid||!active(s)){hint.textContent='Este story já expirou. Feche e tente novamente.';return;}
      const replace=history.state?.ivStoryDialog===highlightPicker.id;closeNow();groups=[{uid,items:[s]}];groupIndex=0;storyIndex=0;
      if(showDialog(viewer,replace)){loadStory();paused=true;updatePause();}else if(replace)history.back();
    });const icon=el('span','iv-highlight-picker-icon','▣');icon.setAttribute('aria-hidden','true');const text=el('span','iv-highlight-picker-label');text.append(el('strong','','Story '+(own.length-i)),el('small','',new Date(s.createdAt.toMillis()).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})));b.append(icon,text,el('span','iv-highlight-picker-arrow','›'));list.append(b);});
  }
  $('iv-highlight-picker-create').onclick=()=>{if(dialog!==highlightPicker)return;const replace=history.state?.ivStoryDialog===highlightPicker.id;closeNow();if(!openEditor(replace)&&replace)history.back();};
  function syncHighlights(){
    const page=document.body.dataset.activePage, uid=page==='perfil'?auth.currentUser?.uid:page==='perfil-publico'&&ivPrivacyAllowed(publicProfileUid)?publicProfileUid:'';
    const session=auth.currentUser?.uid||'guest';if((uid||'')===highlightUid&&session===highlightSession){highlightPage=page;renderHighlights();return;}highlightSession=session;highlightPage=page;
    if(highlightStop)highlightStop();highlightStop=null;highlightUid=uid||'';highlightRows=[];renderHighlights();if(!uid)return;
    highlightStop=onSnapshot(query(collection(db,'storyHighlights'),where('uid','==',uid),limit(100)),{includeMetadataChanges:true},snap=>{
      if(highlightUid!==uid||highlightSession!==session)return;highlightRows=snap.metadata.fromCache?[]:snap.docs.map(d=>({...d.data(),id:d.id})).filter(x=>typeof x.title==='string'&&x.createdAt?.toMillis);renderHighlights();
    },error=>{if(highlightUid===uid){highlightRows=[];renderHighlights();console.warn('Destaques:',error);}});
  }
  function resetHighlight(){highlightPanelSerial++;highlightBusy=false;highlightExisting=null;$('ivs-highlight-panel').hidden=true;viewer.classList.remove('ivs-highlight-open');$('ivs-highlight-error').textContent='';$('ivs-highlight-save').disabled=false;$('ivs-highlight-remove').disabled=false;$('ivs-highlight-close').disabled=false;}
  function closeHighlight(){if(highlightBusy)return;resetHighlight();$('ivs-highlight').focus({preventScroll:true});}
  $('ivs-highlight-close').onclick=closeHighlight;
  $('ivs-highlight').onclick=async()=>{
    const s=current,u=auth.currentUser?.uid;if(!ready||ownerBusy||!s||u!==s.uid||!viewable(s))return;
    resetHighlight();paused=true;updatePause();const token=highlightPanelSerial;$('ivs-highlight-panel').hidden=false;viewer.classList.add('ivs-highlight-open');
    $('ivs-highlight-name').value='';$('ivs-highlight-options').replaceChildren();$('ivs-highlight-choices').replaceChildren();$('ivs-highlight-remove').hidden=true;$('ivs-highlight-save').disabled=true;$('ivs-highlight-title').textContent='Adicionar destaque';
    try{
      const [existing,all]=await Promise.all([getDocFromServer(doc(db,'storyHighlights',s.id)),getDocs(query(collection(db,'storyHighlights'),where('uid','==',u),limit(100)))]);
      if(token!==highlightPanelSerial||s!==current||auth.currentUser?.uid!==u)return;
      highlightExisting=existing.exists()?existing.data():null;
      if(highlightExisting){$('ivs-highlight-name').value=highlightExisting.title;$('ivs-highlight-remove').hidden=false;$('ivs-highlight-title').textContent='Editar destaque';}
      for(const title of new Set(all.docs.map(d=>d.data().title))){if(typeof title!=='string')continue;const option=el('option');option.value=title;$('ivs-highlight-options').append(option);$('ivs-highlight-choices').append(btn('',title,()=>{$('ivs-highlight-name').value=title;}));}
      if(!highlightExisting&&!active(s)){$('ivs-highlight-error').textContent='Este story já expirou.';return;}
      $('ivs-highlight-save').disabled=false;$('ivs-highlight-name').focus({preventScroll:true});
    }catch(e){if(token===highlightPanelSerial)$('ivs-highlight-error').textContent='Não foi possível carregar os destaques. Tente novamente.';}
  };
  async function saveHighlight(remove=false){
    const s=current,u=auth.currentUser?.uid,title=$('ivs-highlight-name').value.trim().replace(/\s+/g,' '),token=highlightPanelSerial;
    if(highlightBusy||!s||u!==s.uid||$('ivs-highlight-panel').hidden||(!remove&&(!title||title.length>24))||(remove&&!highlightExisting))return;
    if(!remove&&!ivModCanInteract()){$('ivs-highlight-error').textContent='Interações indisponíveis para sua conta.';return;}
    if(!remove&&!highlightExisting&&!active(s)){$('ivs-highlight-error').textContent='Este story já expirou.';return;}
    highlightBusy=true;$('ivs-highlight-save').disabled=true;$('ivs-highlight-remove').disabled=true;$('ivs-highlight-close').disabled=true;$('ivs-highlight-error').textContent='Salvando…';
    try{
      const ref=doc(db,'storyHighlights',s.id);
      if(remove)await deleteDoc(ref);else await setDoc(ref,{uid:u,title,createdAt:s.createdAt});
      if(token!==highlightPanelSerial||s!==current||auth.currentUser?.uid!==u)return;
      resetHighlight();if(s.highlight){closeDialog();return;}
      $('ivs-reaction-status').textContent=remove?'Destaque removido.':'Story destacado!';
    }catch(e){if(token===highlightPanelSerial){highlightBusy=false;$('ivs-highlight-save').disabled=false;$('ivs-highlight-remove').disabled=false;$('ivs-highlight-close').disabled=false;$('ivs-highlight-error').textContent='Não foi possível salvar. Tente novamente.';console.warn('Salvar destaque:',e);}}
  }
  $('ivs-highlight-form').addEventListener('submit',e=>{e.preventDefault();saveHighlight();});
  $('ivs-highlight-remove').onclick=()=>saveHighlight(true);
  function renderStrip(){if(uidKey!==key())loadSeen();const gs=sortedGroups(), own=auth.currentUser?.uid;const prev=strip.scrollLeft;strip.replaceChildren();const ownGroup=gs.find(g=>g.uid===own);function item(g,isOwn){const wrap=el('div','ivs-item');const uid=g?.uid||own;const open=btn('ivs-open','',()=>g?openViewer(uid):openEditor());const ring=el('span','ivs-ring'+(!g?' empty':g.items.every(x=>seen.has(x.id))?' seen':''));ring.append(avatar(uid));open.append(ring,el('span','ivs-name',isOwn?'Seu story':obterNomePorUid(uid).split(' ')[0]));wrap.append(open);if(isOwn&&g){const add=btn('ivs-add','+',openEditor);add.setAttribute('aria-label','Adicionar story');wrap.append(add);}else if(isOwn){const add=el('span','ivs-add','+');add.setAttribute('aria-hidden','true');add.style.pointerEvents='none';wrap.append(add);}strip.append(wrap);}
    item(ownGroup,true);gs.filter(g=>g.uid!==own).forEach(g=>item(g,false));strip.scrollLeft=prev;$('iv-stories').hidden=false;$('ivs-strip-error').hidden=!feedError;$('ivs-strip-error').textContent=feedError;syncProfile();}
  function stopFeed(){ivCloseSubscriptions(storySubscriptions);stop=null;records=[];loading=false;}
  function updateStoryRows(){
    records=[...storySubscriptions.values()].flatMap(e=>e.rows).filter(s=>active(s)&&ivPrivacyAllowed(s.uid)).sort((a,b)=>b.createdAt.toMillis()-a.createdAt.toMillis()).slice(0,80);
    loading=[...storySubscriptions.values()].some(e=>!e.ready);feedError=[...storySubscriptions.values()].some(e=>e.error)?'Alguns stories não puderam ser carregados. Confira as regras e o índice do Firebase.':'';
    if(current&&(!viewable(current)||(!current.highlight&&storySubscriptions.get(current.uid)?.ready&&!storySubscriptions.get(current.uid).rows.some(s=>s.id===current.id)&&records.length<80)))closeDialog();renderStrip();syncHighlights();
  }
  function startFeed(force=false){const page=document.body.dataset.activePage;if(!['comunidade','perfil','perfil-publico'].includes(page)){if(!dialog)stopFeed();return;}
    const session=auth.currentUser?.uid||'guest';if(force||!stop||storySession!==session){stopFeed();storySession=session;cutoff=Date.now()-DAY;stop=true;}
    const authors=authResolvido&&publicProfileUsersReady&&!publicProfileUsersError?ivAllowedAuthors():[];
    ivSyncAuthors(storySubscriptions,authors,uid=>query(collection(db,'stories'),where('uid','==',uid),where('createdAt','>',Timestamp.fromMillis(cutoff)),orderBy('createdAt','desc'),limit(80)),updateStoryRows);
    updateStoryRows();
  }
  window.ivPrivateStoriesRefresh=()=>{startFeed();if(current&&!viewable(current))closeDialog();if((dialog===editor&&sharedPost&&!ivPrivacyAllowed(sharedPost.uid))||(dialog===shareMenu&&shareCandidate&&!ivPrivacyAllowed(shareCandidate.uid))||(dialog===viewer&&current&&viewable(current)&&$('ivs-view-post').querySelector('[data-iv-shared-owner]')&&!ivPrivacyAllowed($('ivs-view-post').querySelector('[data-iv-shared-owner]').dataset.ivSharedOwner)))closeDialog();syncHighlights();};
  function setCreateExpanded(open){for(const b of [btnPublicacaoPlus,mobileCreate])b.setAttribute('aria-expanded',String(open));}
  function showDialog(d,replace=false){if(dialog)return false;dialog=d;try{d.showModal();}catch{dialog=null;return false;}const state={...history.state,ivStoryDialog:d.id};if(replace)history.replaceState(state,'',location.href);else history.pushState(state,'',location.href);document.body.classList.add('iv-story-modal-open');if(d===menu)setCreateExpanded(true);return true;}
  window.ivOpenCreateMenu=()=>{if(dialog||!criarPublicacao.hidden||!usuarioPodeInteragir())return false;window.closeMobilePanels?.();return showDialog(menu);};
  function chooseCreate(story){if(dialog!==menu)return;const replace=history.state?.ivStoryDialog===menu.id;closeNow();if(story){if(!openEditor(replace)&&replace){history.back();}}else if(!abrirCriacaoPublicacao({substituirHistorico:replace})&&replace){history.back();}}
  $('iv-create-publication').addEventListener('click',()=>chooseCreate(false));
  $('iv-create-story').addEventListener('click',()=>chooseCreate(true));
  menu.addEventListener('click',event=>{if(event.target===menu){const r=menu.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog();}});
  window.ivSharePostMenu=post=>{
    if(!auth.currentUser||dialog||!criarPublicacao.hidden||!post?.id)return false;
    shareCandidate=post;return showDialog(shareMenu);
  };
  $('iv-share-link').onclick=()=>{const post=shareCandidate;if(dialog!==shareMenu||!post)return;compartilharPost(post);closeDialog();};
  $('iv-share-story').onclick=()=>{
    if(dialog!==shareMenu||!shareCandidate)return;
    const post=shareCandidate,replace=history.state?.ivStoryDialog===shareMenu.id;
    closeNow();if(!openEditor(replace,post)&&replace&&history.state?.ivStoryDialog===shareMenu.id)history.back();
  };
  shareMenu.addEventListener('click',event=>{if(event.target===shareMenu){const b=shareMenu.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)closeDialog();}});
  function closeNow(){const d=dialog;dialog=null;serial++;editorSerial++;cancelAnimationFrame(raf);ready=false;held=false;current=null;photoBusy=false;publishing=false;if(d?.open)d.close();document.body.classList.remove('iv-story-modal-open');if(d===menu)setCreateExpanded(false);$('ivs-image').removeAttribute('src');$('ivs-preview-image').removeAttribute('src');for(const id of ['ivs-preview-post','ivs-view-post']){$(id).hidden=true;$(id).replaceChildren();}sharedPost=null;shareCandidate=null;$('ivs-view-list').hidden=true;resetReport();resetHighlight();renderStrip();}
  function closeDialog(){if(!dialog)return;if(history.state?.ivStoryDialog===dialog.id){history.back();}else closeNow();}
  window.addEventListener('popstate',()=>{if(dialog&&history.state?.ivStoryDialog!==dialog.id)closeNow();});
  document.addEventListener('site:pagechange',()=>{if(dialog&&history.state?.ivStoryDialog!==dialog.id)closeNow();startFeed();syncProfile();syncHighlights();});
  for(const d of [menu,shareMenu,highlightPicker,editor,viewer]){d.querySelectorAll('[data-ivs-close]').forEach(b=>b.addEventListener('click',closeDialog));d.addEventListener('cancel',e=>{e.preventDefault();if(d===viewer&&!$('ivs-highlight-panel').hidden)closeHighlight();else if(d===viewer&&!$('ivs-report-panel').hidden)closeReport();else closeDialog();});}
  const storyTextInput=$('ivs-text');
  const storySuggestions=instalarMencoes(storyTextInput,{somenteMencoes:true});
  storyTextInput.after(storySuggestions);
  function closeStorySuggestions(){storySuggestions.ivClose?.();}
  function renderStoryText(target,text,interactive=false){
    target.replaceChildren();text=String(text||'');const profiles=perfisPorHandle();let offset=0;
    for(const token of tokensMencao(text)){
      const person=profiles.get(token.handle);if(!person)continue;
      target.append(document.createTextNode(text.slice(offset,token.inicio)));
      const mention=el(interactive?'a':'span','ivs-mention',token.literal);
      if(interactive){
        const route=publicProfileLink(person.uid);mention.href='#'+route;mention.setAttribute('aria-label','Abrir perfil de '+token.literal);
        mention.addEventListener('click',event=>{
          if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
          event.preventDefault();event.stopPropagation();
          const state={...history.state};delete state.ivStoryDialog;
          if(dialog===viewer&&history.state?.ivStoryDialog===viewer.id){
            closeNow();history.replaceState(state,'','#'+route);window.showPage?.(route,false);
          }else{closeNow();window.showPage?.(route);}
        });
      }
      target.append(mention);offset=token.fim;
    }
    target.append(document.createTextNode(text.slice(offset)));
  }
  function editorRender(){$('ivs-text').disabled=publishing;const text=$('ivs-text').value;const isPost=kind==='post';editor.classList.toggle('ivs-sharing-post',isPost);editor.querySelector('.ivs-tabs').hidden=isPost;$('ivs-preview-post').hidden=!isPost;$('ivs-position').hidden=isPost;$('iv-story-editor-title').textContent=isPost?'Adicionar ao story':'Criar story';$('ivs-text').placeholder=isPost?'Escreva uma legenda (opcional)…':'Escreva algo ou use @ para marcar alguém...';$('ivs-count').textContent=`${text.length}/200`;$('ivs-preview').style.backgroundColor=color;$('ivs-preview').style.alignItems=position==='topo'?'flex-start':position==='baixo'?'flex-end':'center';$('ivs-preview').style.padding='15px';renderStoryText($('ivs-preview-text'),text||(kind==='texto'?'Escreva algo...':''));$('ivs-preview-text').style.fontWeight=bold?'750':'400';$('ivs-preview-image').hidden=kind!=='foto'||!photo;if(photo&&kind==='foto')$('ivs-preview-image').src=photo;else $('ivs-preview-image').removeAttribute('src');$('ivs-pick').hidden=kind!=='foto'||!!photo;$('ivs-change').hidden=kind!=='foto'||!photo;$('ivs-bold').setAttribute('aria-pressed',String(bold));$('ivs-position').textContent='Posição: '+position;$('ivs-publish').disabled=photoBusy||publishing||(kind==='post'?!sharedPost:kind==='texto'?!text.trim():!photo);$('ivs-publish').textContent=publishing?'Publicando…':photoBusy?'Preparando foto…':'Compartilhar story';editor.querySelectorAll('[data-ivs-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ivsKind===kind)));editor.querySelectorAll('[data-ivs-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ivsColor===color)));}
  function openEditor(replace=false,post=null){if(!usuarioPodeInteragir()||!showDialog(editor,replace===true))return false;editorSerial++;sharedPost=post;kind=post?'post':'texto';$('ivs-preview-post').replaceChildren(...(post?[ivSharedPostCard(post)]:[]));color=colors[0];bold=true;position='centro';photo='';photoBusy=false;publishing=false;$('ivs-text').value='';closeStorySuggestions();$('ivs-file').value='';$('ivs-editor-error').textContent='';editorRender();return true;}
  editor.querySelectorAll('[data-ivs-kind]').forEach(b=>b.addEventListener('click',()=>{if(!publishing&&!sharedPost){kind=b.dataset.ivsKind;editorRender();}}));
  for(const c of colors){const b=btn('','',()=>{color=c;editorRender();});b.dataset.ivsColor=c;b.style.backgroundColor=c;b.setAttribute('aria-label',`Cor ${c}`);editor.querySelector('.ivs-colors').append(b);}
  $('ivs-text').addEventListener('input',editorRender);$('ivs-bold').onclick=()=>{bold=!bold;editorRender();};$('ivs-position').onclick=()=>{position=positions[(positions.indexOf(position)+1)%positions.length];editorRender();};$('ivs-pick').onclick=$('ivs-change').onclick=()=>{if(!publishing)$('ivs-file').click();};
  $('ivs-file').addEventListener('change',async()=>{const f=$('ivs-file').files[0];$('ivs-file').value='';if(!f||publishing)return;const token=++editorSerial;photoBusy=true;$('ivs-editor-error').textContent='';editorRender();try{const result=await comprimirImagem(f,250000);if(token===editorSerial&&dialog===editor)photo=result;}catch(e){if(token===editorSerial)$('ivs-editor-error').textContent=e.message||'Não foi possível preparar a foto.';}finally{if(token===editorSerial){photoBusy=false;editorRender();}}});
  $('ivs-publish').onclick=async()=>{if(publishing||photoBusy||!usuarioPodeInteragir())return;const text=$('ivs-text').value.trim();if(kind==='post'?!sharedPost:kind==='texto'?!text:!photo)return;const uid=auth.currentUser.uid, token=editorSerial;
    if(tokensMencao(text).length&&(!publicProfileUsersReady||publicProfileUsersError)){$('ivs-editor-error').textContent='Não foi possível consultar os perfis para marcar pessoas. Tente novamente.';return;}
    closeStorySuggestions();publishing=true;editorRender();$('ivs-editor-error').textContent='';try{const recipients=await ivMentionRecipients([text],uid,kind==='post'?1:MAX_MENTIONS);if(token!==editorSerial||dialog!==editor||auth.currentUser?.uid!==uid)return;const ref=doc(collection(db,'stories'));const batch=writeBatch(db);batch.set(ref,{uid,createdAt:serverTimestamp()});batch.set(doc(db,'storyMedia',ref.id),{uid,kind,text,photo:kind==='foto'?photo:'',color,bold,position,...(kind==='post'?{postId:sharedPost.id}:{})});
    for(const destinatarioUid of recipients){batch.set(doc(db,'notificacoes',destinatarioUid,'itens',`mencao_story--${ref.id}--${uid}`),{destinatarioUid,atorUid:uid,tipo:'mencao_story',storyId:ref.id,lida:false,criadoEm:serverTimestamp()});}
    await ivSpamCommit(batch,uid,'story',ref,kind==='texto'?text:kind==='post'?JSON.stringify([sharedPost.id,text]):'');if(token===editorSerial&&dialog===editor)closeDialog();}catch(e){console.error(e);if(token===editorSerial)$('ivs-editor-error').textContent=(e.ivMentionError||e.ivSpamError)?e.message:'Não foi possível publicar. Confira sua conexão e tente novamente.';}finally{if(token===editorSerial){publishing=false;editorRender();}}};
  function openViewer(uid){if(dialog)return;groups=sortedGroups();groupIndex=groups.findIndex(g=>g.uid===uid);if(groupIndex<0)return;storyIndex=Math.max(0,groups[groupIndex].items.findIndex(s=>!seen.has(s.id)));if(showDialog(viewer))loadStory();}
  // Open the exact story, even if it has fallen outside the 80-item feed.
  let notificationOpenSerial=0;
  window.ivOpenStoryNotification=async n=>{
    const token=++notificationOpenSerial, uid=auth.currentUser?.uid;
    if(!uid||uid!==n.destinatarioUid||!(/^[A-Za-z0-9]{20}$/).test(n.storyId||''))return;
    try{
      const snap=await getDocFromServer(doc(db,'stories',n.storyId));
      if(token!==notificationOpenSerial||uid!==auth.currentUser?.uid||dialog)return;
      const story=snap.exists()?{...snap.data(),id:snap.id}:null;
      const owner=n.tipo==='mencao_story'?n.atorUid:uid;
      if(!story||story.uid!==owner||!active(story)){alert('Este story expirou ou foi excluído.');return;}
      if(window.showPage?.('comunidade')===false)return;
      groups=sortedGroups();groupIndex=groups.findIndex(g=>g.uid===owner);
      if(groupIndex<0){groups.unshift({uid:owner,items:[story]});groupIndex=0;}
      const items=groups[groupIndex].items;
      if(!items.some(x=>x.id===story.id)){items.push(story);items.sort((a,b)=>a.createdAt.toMillis()-b.createdAt.toMillis());}
      storyIndex=items.findIndex(x=>x.id===story.id);
      if(showDialog(viewer))loadStory();
    }catch(e){if(token===notificationOpenSerial&&uid===auth.currentUser?.uid){console.warn('Abrir story:',e);alert('Não foi possível abrir o story. Tente novamente.');}}
  };
  function side(id,g,direction){const c=$(id);c.hidden=!g;c.replaceChildren();if(!g)return;const b=btn('','',()=>{if(!$('ivs-report-panel').hidden)return;groupIndex+=direction;storyIndex=direction<0?groups[groupIndex].items.length-1:0;loadStory();});b.append(avatar(g.uid),el('strong','',obterNomePorUid(g.uid)));c.append(b);}
  function progress(){const spans=$('ivs-progress');spans.replaceChildren();for(let i=0;i<groups[groupIndex].items.length;i++){const s=el('span'),bar=el('i');bar.style.width=i<storyIndex?'100%':'0%';s.append(bar);spans.append(s);}}
  function updatePause(){const b=$('ivs-pause');b.textContent=paused?'▶':'Ⅱ';b.setAttribute('aria-label',paused?'Continuar':'Pausar');}
  function tick(t){if(!dialog||dialog!==viewer||!current)return;if(!viewable(current)){if(!$('ivs-report-panel').hidden)resetReport();if(!$('ivs-highlight-panel').hidden)resetHighlight();advance(1);return;}if(ready&&!paused&&!held&&$('ivs-highlight-panel').hidden&&$('ivs-report-panel').hidden&&$('ivs-view-list').hidden&&!document.hidden){elapsed+=lastFrame?Math.min(t-lastFrame,100):0;const bar=$('ivs-progress').children[storyIndex]?.firstChild;if(bar)bar.style.width=`${Math.min(100,elapsed/DURATION*100)}%`;if(elapsed>=DURATION){advance(1);return;}}lastFrame=t;raf=requestAnimationFrame(tick);}
  function advance(dir){if(!dialog||dialog!==viewer||!$('ivs-report-panel').hidden||!$('ivs-highlight-panel').hidden||ownerBusy)return;storyIndex+=dir;if(storyIndex>=groups[groupIndex].items.length){groupIndex++;storyIndex=0;}else if(storyIndex<0){if(groupIndex===0){storyIndex=0;}else{groupIndex--;storyIndex=groups[groupIndex].items.length-1;}}if(groupIndex>=groups.length){closeDialog();return;}loadStory();}
  async function loadStory(){cancelAnimationFrame(raf);const token=++serial;current=groups[groupIndex]?.items[storyIndex];if(!viewable(current)){advance(1);return;}const s=current;elapsed=0;lastFrame=0;paused=false;held=false;ready=false;viewReady=false;liked=false;reactionBusy=false;ownerBusy=false;resetReport();resetHighlight();updatePause();$('ivs-view-list').hidden=true;$('ivs-loading').hidden=false;$('ivs-loading').textContent='Carregando…';$('ivs-content').style.backgroundColor=colors[0];$('ivs-caption').textContent='';$('ivs-view-post').hidden=true;$('ivs-view-post').replaceChildren();$('ivs-content').classList.remove('ivs-sharing-post');$('ivs-image').hidden=true;$('ivs-image').removeAttribute('src');$('ivs-author').textContent=obterNomePorUid(s.uid);$('ivs-time').textContent=s.highlight?'Destaque · '+s.title:tempoRelativo(s.createdAt);aplicarAvatar($('ivs-avatar'),s.uid);const own=s.uid===auth.currentUser?.uid;$('ivs-views').hidden=!own||s.highlight;$('ivs-delete').hidden=!own||s.highlight;$('ivs-highlight').hidden=!own;$('ivs-highlight').disabled=true;$('ivs-highlight').textContent=s.highlight?'Editar destaque':'Destacar';$('ivs-report').hidden=own||!auth.currentUser;$('ivs-report').disabled=true;$('ivs-like').hidden=own||!auth.currentUser||s.highlight;$('ivs-like').disabled=true;$('ivs-like').setAttribute('aria-pressed','false');$('ivs-reaction-status').textContent='';progress();side('ivs-prev-user',groups[groupIndex-1],-1);side('ivs-next-user',groups[groupIndex+1],1);raf=requestAnimationFrame(tick);
    try{if(s.highlight){const marker=await getDocFromServer(doc(db,'storyHighlights',s.id));if(token!==serial||dialog!==viewer)return;if(!marker.exists()||marker.data().uid!==s.uid)throw Error('Destaque indisponível');}const snap=await getDocFromServer(doc(db,'storyMedia',s.id));if(token!==serial||dialog!==viewer)return;if(!snap.exists()||!viewable(s))throw Error('Story indisponível');const m=snap.data();$('ivs-content').style.backgroundColor=colors.includes(m.color)?m.color:colors[0];$('ivs-content').style.alignItems=m.position==='topo'?'flex-start':m.position==='baixo'?'flex-end':'center';renderStoryText($('ivs-caption'),m.text||'',true);$('ivs-caption').style.fontWeight=m.bold?'750':'400';if(m.kind==='post'){
      let post=null;try{if(typeof m.postId==='string'&&/^[A-Za-z0-9]{20}$/.test(m.postId)){const original=await getDocFromServer(doc(db,'posts',m.postId));if(original.exists())post={...original.data(),id:original.id};}}catch(error){console.warn('Publicação compartilhada:',error);}
      if(token!==serial||dialog!==viewer)return;
      $('ivs-content').classList.add('ivs-sharing-post');$('ivs-view-post').hidden=false;$('ivs-view-post').replaceChildren(ivSharedPostCard(post,()=>{
        if(!post||token!==serial||dialog!==viewer||!$('ivs-report-panel').hidden||!$('ivs-highlight-panel').hidden||!$('ivs-view-list').hidden)return;
        const route='post-'+post.id,state={...history.state};delete state.ivStoryDialog;
        const replace=history.state?.ivStoryDialog===viewer.id;closeNow();ultimoLinkPost='';
        if(replace){history.replaceState(state,'','#'+route);window.showPage?.(route,false,false);}else window.showPage?.(route,true,false);
        agendarRenderPosts();
      }));
    }if(m.kind==='foto'&&/^data:image\/jpeg;base64,/.test(m.photo||'')){await carregarImagem(m.photo);if(token!==serial||dialog!==viewer)return;$('ivs-image').src=m.photo;$('ivs-image').hidden=false;}$('ivs-loading').hidden=true;ready=true;$('ivs-report').disabled=reportedStories.has(auth.currentUser?.uid+'--'+s.id);$('ivs-highlight').disabled=false;if(!s.highlight){markSeen(s.id);renderStrip();recordView(s,token);}}catch(e){if(token!==serial)return;$('ivs-loading').textContent='Story indisponível';ready=true;elapsed=DURATION-1800;console.warn('Story:',e);}}
  async function recordView(s,token){const u=auth.currentUser;if(!u||u.uid===s.uid)return;try{const ref=doc(db,'stories',s.id,'views',u.uid);const was=await getDocFromServer(ref);if(!was.exists())await setDoc(ref,{uid:u.uid,seenAt:serverTimestamp(),liked:false});if(token===serial&&auth.currentUser?.uid===u.uid){liked=was.exists()&&was.data().liked===true;viewReady=true;$('ivs-like').disabled=false;$('ivs-like').setAttribute('aria-pressed',String(liked));}}catch(e){console.warn('Visualização:',e);}}
  // Commit the reaction and notification together. A stable ID prevents duplicates.
  async function commitStoryReaction(s,u,next){
    const viewRef=doc(db,'stories',s.id,'views',u);
    const notificationRef=doc(db,'notificacoes',s.uid,'itens',`curtida_story--${s.id}--${u}`);
    return runTransaction(db,async tx=>{
      const before=await tx.get(viewRef);
      if(!before.exists())throw Error('Visualização indisponível');
      if(before.data().liked===next)return next;
      tx.update(viewRef,{liked:next});
      if(next)tx.set(notificationRef,{destinatarioUid:s.uid,atorUid:u,tipo:'curtida_story',storyId:s.id,lida:false,criadoEm:serverTimestamp()});
      else tx.delete(notificationRef);
      return next;
    });
  }
  $('ivs-like').onclick=async()=>{
    if(!viewReady||reactionBusy||!current||!auth.currentUser||current.uid===auth.currentUser.uid)return;
    if(!ivModCanInteract()){$('ivs-reaction-status').textContent='Interações indisponíveis para sua conta.';return;}
    const token=serial,s=current,u=auth.currentUser.uid,next=!liked;
    reactionBusy=true;$('ivs-like').disabled=true;$('ivs-reaction-status').textContent='';
    try{
      const result=await commitStoryReaction(s,u,next);
      if(token===serial&&auth.currentUser?.uid===u){liked=result;$('ivs-like').setAttribute('aria-pressed',String(liked));}
    }catch(e){console.warn('Curtir story:',e);if(token===serial&&auth.currentUser?.uid===u)$('ivs-reaction-status').textContent='Não foi possível atualizar a curtida. Tente novamente.';}
    finally{if(token===serial&&auth.currentUser?.uid===u){reactionBusy=false;$('ivs-like').disabled=false;}}
  };
  function resetReport(){
    $('ivs-report-panel').hidden=true; $('ivs-report-form').reset(); $('ivs-report-error').textContent='';
    reportBusy=false; $('ivs-report-send').disabled=false; $('ivs-report-send').textContent='Enviar denúncia'; $('ivs-report-close').disabled=false;
    viewer.classList.remove('ivs-report-open');
  }
  function closeReport(){if(reportBusy)return;resetReport();$('ivs-report').focus({preventScroll:true});}
  $('ivs-report').onclick=()=>{
    if(!ready||!current||!viewable(current)||!auth.currentUser||current.uid===auth.currentUser.uid)return;
    resetReport(); $('ivs-report-panel').hidden=false; viewer.classList.add('ivs-report-open');
    $('ivs-report-form').querySelector('input').focus({preventScroll:true});
  };
  $('ivs-report-close').onclick=closeReport;
  $('ivs-report-form').addEventListener('submit',async e=>{
    e.preventDefault(); const u=auth.currentUser?.uid, s=current, token=serial;
    if(reportBusy||!u||!s||!viewable(s)||s.uid===u)return;
    const reason=new FormData(e.currentTarget).get('reason'), detail=$('ivs-report-detail').value.trim();
    if(!Object.hasOwn(IV_STORY_REPORT_REASONS,reason))return;
    const id=s.id+'--'+u, ref=doc(db,'storyReports',id);
    reportBusy=true; $('ivs-report-send').disabled=true; $('ivs-report-close').disabled=true; $('ivs-report-send').textContent='Enviando…'; $('ivs-report-error').textContent='';
    let sent=false, duplicate=false;
    try{await setDoc(ref,{storyId:s.id,uid:u,ownerUid:s.uid,reason,detail,status:'pending',createdAt:serverTimestamp()}); sent=true;}
    catch(error){try{const previous=await getDocFromServer(ref);duplicate=previous.exists()&&previous.data().uid===u;}catch{} if(!duplicate)console.warn('Denunciar story:',error);}
    if(sent||duplicate)reportedStories.add(u+'--'+s.id);
    if(token!==serial||auth.currentUser?.uid!==u)return;
    reportBusy=false; $('ivs-report-close').disabled=false; $('ivs-report-send').disabled=false; $('ivs-report-send').textContent='Enviar denúncia';
    if(sent||duplicate){resetReport();$('ivs-report').disabled=true;$('ivs-reaction-status').textContent=duplicate?'Você já denunciou este story.':'Denúncia enviada. Obrigado por avisar.';paused=true;updatePause();$('ivs-pause').focus({preventScroll:true});}
    else $('ivs-report-error').textContent='Não foi possível enviar. Confira sua conexão e tente novamente.';
  });
  $('ivs-pause').onclick=()=>{paused=!paused;updatePause();};
  viewer.querySelectorAll('.ivs-tap').forEach(b=>{let down=0;const release=()=>{held=false;};b.addEventListener('pointerdown',()=>{held=true;down=performance.now();});b.addEventListener('pointerup',release);b.addEventListener('pointercancel',()=>{release();down=0;});b.addEventListener('pointerleave',release);b.addEventListener('click',()=>{const long=down&&performance.now()-down>320;down=0;if(!long)advance(b.classList.contains('ivs-prev')?-1:1);});});
  viewer.addEventListener('keydown',e=>{if(!$('ivs-report-panel').hidden||!$('ivs-highlight-panel').hidden)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1);}});
  $('ivs-views').onclick=async()=>{if(!current||current.uid!==auth.currentUser?.uid)return;const token=serial,s=current;$('ivs-view-list').hidden=false;$('ivs-view-count').textContent='Carregando…';$('ivs-view-people').replaceChildren();try{const snap=await getDocs(query(collection(db,'stories',s.id,'views'),orderBy('seenAt','desc'),limit(100)));if(token!==serial)return;const items=snap.docs.map(d=>d.data()).filter(v=>!ivBlocked(v.uid));$('ivs-view-count').textContent=`${items.length===100?'100+':items.length} visualizações · ${items.filter(v=>v.liked).length} curtidas${items.length===100?' (entre as 100 mais recentes)':''}`;for(const v of items){const r=el('div','ivs-view-row');r.append(avatar(v.uid),el('b','',obterNomePorUid(v.uid)));if(v.liked)r.append(el('em','','♥'));$('ivs-view-people').append(r);}}catch(e){if(token===serial)$('ivs-view-count').textContent='Não foi possível carregar.';}};
  $('ivs-views-close').onclick=()=>{$('ivs-view-list').hidden=true;};
  $('ivs-delete').onclick=async()=>{if(ownerBusy||!current||current.uid!==auth.currentUser?.uid)return;paused=true;updatePause();if(!confirm('Excluir este story?'))return;const s=current,token=serial;ownerBusy=true;try{const batch=writeBatch(db);batch.delete(doc(db,'storyMedia',s.id));batch.delete(doc(db,'stories',s.id));batch.delete(doc(db,'storyHighlights',s.id));await batch.commit();records=records.filter(r=>r.id!==s.id);renderStrip();if(token===serial)closeDialog();}catch(e){if(token===serial)alert('Não foi possível excluir o story.');}finally{if(token===serial)ownerBusy=false;}};
  window.ivStoriesSyncProfile=()=>{if(uidKey!==key())loadSeen();renderStrip();syncHighlights();};
  onAuthStateChanged(auth,()=>{if(dialog)closeDialog();loadSeen();renderStrip();startFeed(true);syncHighlights();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(Date.now()-cutoff>300000+DAY)startFeed(true);renderStrip();}});
  setInterval(()=>{if(document.hidden)return;if(Date.now()-cutoff>DAY+300000)startFeed(true);if(records.some(r=>!active(r))){records=records.filter(active);renderStrip();}},30000);
  loadSeen();startFeed();syncHighlights();
})();

// Bloqueios bilaterais de interação. Os documentos são visíveis apenas aos envolvidos.
function ivBlockStart(user){
  const uid=user?.uid||''; if(uid===ivBlockOwner && (ivBlockStops.length||!uid))return;
  const epoch=++ivBlockEpoch; ivBlockStops.forEach(stop=>stop());ivBlockStops=[];
  ivBlockOwner=uid;ivBlockOut=new Set();ivBlockIn=new Set();ivBlockReady=false;ivBlockError=false;ivBlockBusy=false;
  ivBlockRefresh();if(!uid)return;
  let outReady=false,inReady=false;
  for(const [field,other,out] of [['actorUid','targetUid',true],['targetUid','actorUid',false]]){
    ivBlockStops.push(onSnapshot(query(collection(db,'userBlocks'),where(field,'==',uid)),{includeMetadataChanges:true},snap=>{
      if(epoch!==ivBlockEpoch||auth.currentUser?.uid!==uid)return;
      const next=new Set(snap.docs.map(d=>d.data()[other]));
      if(out){ivBlockOut=next;outReady=!snap.metadata.fromCache;}else{ivBlockIn=next;inReady=!snap.metadata.fromCache;}
      ivBlockReady=outReady&&inReady&&!ivBlockError;ivBlockRefresh();
    },()=>{if(epoch!==ivBlockEpoch)return;ivBlockError=true;ivBlockReady=false;ivBlockRefresh();}));
  }
}
function ivBlockRefresh(){
  ivPrivacyRefresh();ivRequestsRender();
  hashtagIndexSource=null;atualizarFiltrosFeed();publicProfileRender();followRender();ivSearchRender();renderizarNotificacoes();window.ivStoriesSyncProfile?.();
  if(comentariosAbertos.size)fecharComentariosAtivos();ivBlockRender();
}
function ivBlockRender(){
  const list=document.getElementById('iv-block-list'), status=document.getElementById('iv-block-status');
  if(!list||!status)return;list.replaceChildren();
  const mine=auth.currentUser?.uid===ivBlockOwner&&!!ivBlockOwner;
  status.textContent=!mine?'':ivBlockError?'Não foi possível carregar os bloqueios. Confira as regras do Firebase e recarregue a página.':!ivBlockReady?'Carregando contas bloqueadas…':ivBlockOut.size?'':'Nenhuma conta bloqueada.';
  if(!mine)return;
  for(const uid of [...ivBlockOut].sort((a,b)=>obterNomePorUid(a).localeCompare(obterNomePorUid(b),'pt-BR'))){
    const row=document.createElement('div');row.className='iv-block-row';
    const av=document.createElement('span');av.className='follow-avatar';aplicarAvatar(av,uid);
    const name=document.createElement('div');name.className='iv-block-name';const strong=document.createElement('strong');strong.textContent=obterNomePorUid(uid);const small=document.createElement('small');small.textContent=obterUsernamePorUid(uid)?'@'+obterUsernamePorUid(uid):'Conta da comunidade';name.append(strong,small);
    const button=document.createElement('button');button.type='button';button.className='iv-settings-action';button.textContent='Desbloquear';button.disabled=!ivBlockReady||ivBlockBusy;button.onclick=()=>ivBlockChange(uid,false);row.append(av,name,button);list.append(row);
  }
}
async function ivBlockChange(target,block){
  const actor=auth.currentUser?.uid;if(!actor||actor!==ivBlockOwner||!target||target===actor||!ivBlockReady||ivBlockBusy)return;
  const name=obterNomePorUid(target);if(!confirm(block?'Bloquear '+name+'? Vocês deixarão de se seguir e não poderão interagir entre si.':'Desbloquear '+name+'? As conexões anteriores não serão restauradas.'))return;
  const epoch=ivBlockEpoch;ivBlockBusy=true;ivBlockRender();publicProfileRender();
  try{
    const ref=doc(db,'userBlocks',actor+'~'+target);
    if(block){
      const a=doc(db,'seguidores',actor+'~'+target), b=doc(db,'seguidores',target+'~'+actor);
      const ra=doc(db,'followRequests',actor+'~'+target),rb=doc(db,'followRequests',target+'~'+actor);
      await runTransaction(db,async tx=>{const x=await tx.get(a), y=await tx.get(b), p=await tx.get(ra), q=await tx.get(rb);tx.set(ref,{actorUid:actor,targetUid:target,createdAt:serverTimestamp()});if(x.exists())tx.delete(a);if(y.exists())tx.delete(b);if(p.exists())tx.delete(ra);if(q.exists())tx.delete(rb);});
    }else await deleteDoc(ref);
    if(epoch!==ivBlockEpoch||auth.currentUser?.uid!==actor)return;
    if(block)ivBlockOut.add(target);else ivBlockOut.delete(target);
    ivBlockRefresh();mostrarMensagem(block?'Conta bloqueada.':'Conta desbloqueada.');
  }catch(error){if(epoch===ivBlockEpoch)mostrarMensagem('Não foi possível alterar o bloqueio. Confira a conexão e as regras do Firebase.','erro');console.warn('Bloqueio:',error.code);}
  finally{if(epoch===ivBlockEpoch){ivBlockBusy=false;ivBlockRender();publicProfileRender();}}
}
document.getElementById('iv-block-profile').onclick=()=>ivBlockChange(publicProfileUid,true);
document.getElementById('iv-blocked-profile-unblock').onclick=()=>ivBlockChange(publicProfileUid,false);
document.addEventListener('site:pagechange',ivBlockRender);


// Controle de menções: política pública no perfil; notificações protegidas pelo Firestore.
function ivMentionPolicy(profile){const value=profile?.mentionPolicy;return ['todos','seguindo','ninguem'].includes(value)?value:'todos';}
const ivMentionCache=new Map();
function ivMentionFollowCached(target,actor){
  const key=target+'~'+actor, now=Date.now(), cached=ivMentionCache.get(key);
  if(cached&&cached.until>now)return cached.promise;
  const promise=getDoc(doc(db,'seguidores',key)).then(snap=>snap.exists()).catch(()=>false);
  if(ivMentionCache.size>=100)ivMentionCache.delete(ivMentionCache.keys().next().value);
  ivMentionCache.set(key,{until:now+60000,promise});return promise;
}
function ivMentionError(message){const e=new Error(message);e.ivMentionError=true;return e;}
async function ivMentionRecipients(texts,actor,max){
  const tokens=texts.flatMap(tokensMencao);if(!tokens.length)return new Set();
  if(!publicProfileUsersReady||publicProfileUsersError)throw ivMentionError('Não foi possível consultar os perfis para marcar pessoas. Tente novamente.');
  const profiles=perfisPorHandle(true), candidates=new Map();
  for(const token of tokens){const person=profiles.get(token.handle);if(person&&person.uid!==actor)candidates.set(person.uid,person);}
  if(candidates.size>max)throw ivMentionError(`Mencione no máximo ${max} pessoas por envio.`);
  for(const [uid,person] of candidates){
    if(ivBlocked(uid))throw ivMentionError(`Não é possível mencionar @${person.handle}. Remova a marcação para continuar.`);
    let allowed=false;
    try{
      const snap=await getDocFromServer(doc(db,'usuarios',uid));
      if(snap.exists()&&normalizarUsername(snap.data().username)===person.handle){
        const policy=ivMentionPolicy(snap.data());
        allowed=policy==='todos'||(policy==='seguindo'&&(await getDocFromServer(doc(db,'seguidores',uid+'~'+actor))).exists());
      }
    }catch{throw ivMentionError('Não foi possível verificar as permissões de menção. Confira sua conexão e tente novamente.');}
    if(!allowed)throw ivMentionError(`@${person.handle} não permite esta menção. Remova a marcação para continuar.`);
  }
  if(auth.currentUser?.uid!==actor)throw ivMentionError('Sua sessão mudou. Entre novamente.');
  return new Set(candidates.keys());
}
const ivMentionSettings={uid:'',busy:false,epoch:0};
function ivMentionSettingsSync(user=auth.currentUser){
  const field=document.getElementById('iv-mention-options'),status=document.getElementById('iv-mention-status');
  const uid=user?.uid||'';
  if(uid!==ivMentionSettings.uid){ivMentionSettings.uid=uid;ivMentionSettings.epoch++;ivMentionSettings.busy=false;status.textContent='';status.removeAttribute('data-error');ivMentionCache.clear();}
  const profile=uid?(perfilAtual?.uid===uid?perfilAtual:perfisUsuarios.get(uid)):null;
  field.disabled=!uid||!profile||ivMentionSettings.busy;
  if(!ivMentionSettings.busy)field.querySelectorAll('input').forEach(input=>input.checked=Boolean(profile)&&input.value===ivMentionPolicy(profile));
  if(uid&&!profile)status.textContent='Seu perfil ainda não está disponível.';
  else if(status.textContent==='Seu perfil ainda não está disponível.')status.textContent='';
}
document.querySelectorAll('[name="iv-mention-policy"]').forEach(input=>input.addEventListener('change',async()=>{
  const uid=auth.currentUser?.uid,field=document.getElementById('iv-mention-options'),status=document.getElementById('iv-mention-status');
  if(!input.checked||!uid||field.disabled||ivMentionSettings.busy||uid!==ivMentionSettings.uid)return;
  const epoch=ivMentionSettings.epoch,value=input.value;
  if(!['todos','seguindo','ninguem'].includes(value))return;
  ivMentionSettings.busy=true;field.disabled=true;status.textContent='Salvando…';status.removeAttribute('data-error');
  try{
    await setDoc(doc(db,'usuarios',uid),{mentionPolicy:value,atualizadoEm:serverTimestamp()},{merge:true});
    if(epoch!==ivMentionSettings.epoch||auth.currentUser?.uid!==uid)return;
    if(perfilAtual?.uid===uid)perfilAtual={...perfilAtual,mentionPolicy:value};
    if(perfisUsuarios.has(uid))perfisUsuarios.set(uid,{...perfisUsuarios.get(uid),mentionPolicy:value});
    status.textContent='Preferência salva.';
  }catch(error){if(epoch===ivMentionSettings.epoch&&auth.currentUser?.uid===uid){status.textContent='Não foi possível salvar. Confira a conexão e as regras do Firebase.';status.dataset.error='true';}}
  finally{if(epoch===ivMentionSettings.epoch&&auth.currentUser?.uid===uid){ivMentionSettings.busy=false;ivMentionSettingsSync();}}
}));


// Controle de comentários: o dono da publicação decide quem pode escrever.
function ivCommentPolicy(profile){const value=profile?.commentPolicy;return ['todos','seguidores','ninguem'].includes(value)?value:'todos';}
function ivCommentAccess(owner,user=auth.currentUser){
  const actor=user?.uid;
  if(!actor)return {allowed:false,message:'Entre na sua conta para participar da conversa.'};
  if(owner===actor)return {allowed:true,message:''};
  if(!owner||!ivPrivacyAllowed(owner))return {allowed:false,message:'Comentários indisponíveis para esta conta.'};
  const profile=perfisUsuarios.get(owner);
  if(!profile||publicProfileUsersError)return {allowed:false,message:'Não foi possível verificar as permissões de comentários.'};
  const policy=ivCommentPolicy(profile);
  if(policy==='todos')return {allowed:true,message:''};
  if(policy==='ninguem')return {allowed:false,message:'O autor limitou os comentários desta publicação.'};
  if(followOwner!==actor||!followOwnReady||followOwnError)return {allowed:false,message:followOwnError?'Não foi possível verificar quem você segue.':'Verificando permissões de comentários…'};
  return followOwn.has(owner)?{allowed:true,message:''}:{allowed:false,message:'Somente seguidores do autor podem comentar.'};
}
function ivCommentSyncDialog(dialog){
  if(!dialog?.classList.contains('dialog-comentarios')||!('ivCommentOwner' in dialog.dataset))return;
  const {allowed,message}=ivCommentAccess(dialog.dataset.ivCommentOwner);
  dialog.dataset.ivCommentAllowed=String(allowed);
  const notice=dialog.querySelector('[data-iv-comment-notice]');
  if(notice){notice.textContent=message;notice.hidden=allowed;}
  if(!allowed){
    dialog.querySelectorAll('[data-iv-comment-suggestions], .form-resposta-comentario .iv-mention-list').forEach(x=>x.ivClose?.());
    dialog.querySelectorAll('.form-resposta-comentario').forEach(form=>form.hidden=true);
  }
  const empty=dialog.querySelector('.comentarios-estado-empty p');
  if(empty)empty.textContent=allowed?'Seja o primeiro a comentar esta publicação.':'Não há comentários para exibir.';
}
async function ivCommentVerify(owner,actor){
  if(!owner||auth.currentUser?.uid!==actor)throw new Error('Sua sessão mudou. Entre novamente.');
  if(owner===actor)return;
  if(ivBlocked(owner))throw new Error('Comentários indisponíveis para esta conta.');
  let policy,following=false;
  try{
    const snap=await getDocFromServer(doc(db,'usuarios',owner));
    if(!snap.exists())throw new Error('Perfil indisponível');
    policy=ivCommentPolicy(snap.data());
    if(policy==='seguidores')following=(await getDocFromServer(doc(db,'seguidores',actor+'~'+owner))).exists();
  }catch{throw new Error('Não foi possível verificar as permissões de comentários. Confira sua conexão.');}
  if(auth.currentUser?.uid!==actor)throw new Error('Sua sessão mudou. Entre novamente.');
  if(policy==='ninguem')throw new Error('O autor limitou os comentários desta publicação.');
  if(policy==='seguidores'&&!following)throw new Error('Somente seguidores do autor podem comentar.');
}
const ivCommentSettings={uid:'',busy:false,epoch:0};
function ivCommentSettingsSync(user=auth.currentUser){
  const field=document.getElementById('iv-comment-options'),status=document.getElementById('iv-comment-status');
  const uid=user?.uid||'';
  if(uid!==ivCommentSettings.uid){ivCommentSettings.uid=uid;ivCommentSettings.epoch++;ivCommentSettings.busy=false;status.textContent='';status.removeAttribute('data-error');}
  const profile=uid?(perfilAtual?.uid===uid?perfilAtual:perfisUsuarios.get(uid)):null;
  field.disabled=!uid||!profile||ivCommentSettings.busy;
  if(!ivCommentSettings.busy)field.querySelectorAll('input').forEach(input=>input.checked=Boolean(profile)&&input.value===ivCommentPolicy(profile));
  if(uid&&!profile)status.textContent='Seu perfil ainda não está disponível.';
  else if(status.textContent==='Seu perfil ainda não está disponível.')status.textContent='';
}
document.querySelectorAll('[name="iv-comment-policy"]').forEach(input=>input.addEventListener('change',async()=>{
  const uid=auth.currentUser?.uid,field=document.getElementById('iv-comment-options'),status=document.getElementById('iv-comment-status');
  if(!input.checked||!uid||field.disabled||ivCommentSettings.busy||uid!==ivCommentSettings.uid)return;
  const epoch=ivCommentSettings.epoch,value=input.value;
  if(!['todos','seguidores','ninguem'].includes(value))return;
  ivCommentSettings.busy=true;field.disabled=true;status.textContent='Salvando…';status.removeAttribute('data-error');
  try{
    await setDoc(doc(db,'usuarios',uid),{commentPolicy:value,atualizadoEm:serverTimestamp()},{merge:true});
    if(epoch!==ivCommentSettings.epoch||auth.currentUser?.uid!==uid)return;
    if(perfilAtual?.uid===uid)perfilAtual={...perfilAtual,commentPolicy:value};
    if(perfisUsuarios.has(uid))perfisUsuarios.set(uid,{...perfisUsuarios.get(uid),commentPolicy:value});
    status.textContent='Preferência salva.';
  }catch(error){if(epoch===ivCommentSettings.epoch&&auth.currentUser?.uid===uid){status.textContent='Não foi possível salvar. Confira a conexão e as regras do Firebase.';status.dataset.error='true';}}
  finally{if(epoch===ivCommentSettings.epoch&&auth.currentUser?.uid===uid){ivCommentSettings.busy=false;ivCommentSettingsSync();}}
}));


// Preferências privadas de exibição de avisos, sem acoplar a entrega de notificações às interações.
function ivNotifySync(){
  const field=document.getElementById('iv-notify-options');
  const retry=document.getElementById('iv-notify-retry');
  const active=Boolean(ivNotify.uid && auth.currentUser?.uid===ivNotify.uid);
  field.disabled=!active||!ivNotify.ready||ivNotify.busy;
  retry.hidden=!active||!ivNotify.error;
  if(!ivNotify.busy)field.querySelectorAll('input').forEach(input=>input.checked=active && ivNotify.values[input.value]!==false);
}
function ivNotifyStatus(message='',error=false){
  const status=document.getElementById('iv-notify-status');
  status.textContent=message;
  if(error)status.dataset.error='true';else status.removeAttribute('data-error');
}
function ivNotifyStart(user){
  ivNotify.stop?.();ivNotify.stop=null;
  const epoch=++ivNotify.epoch,uid=user?.uid||'';
  Object.assign(ivNotify,{uid,ready:false,busy:false,error:false,values:ivNotifyDefaults()});
  ivNotifyStatus(uid?'Carregando preferências…':'');ivNotifySync();
  if(!uid)return;
  ivNotify.stop=onSnapshot(doc(db,'notificationPreferences',uid),{includeMetadataChanges:true},snap=>{
    if(epoch!==ivNotify.epoch||auth.currentUser?.uid!==uid||snap.metadata.hasPendingWrites)return;
    // A ausência de documento no cache não comprova que a conta usa os padrões.
    if(snap.metadata.fromCache&&!snap.exists()&&!ivNotify.ready)return;
    const data=snap.data()||{};
    ivNotify.values=Object.fromEntries(ivNotifyKeys.map(key=>[key,data[key]!==false]));
    const first=!ivNotify.ready;
    ivNotify.ready=true;ivNotify.error=false;
    if(first&&!ivNotify.busy)ivNotifyStatus();
    ivNotifySync();renderizarNotificacoes();
  },error=>{
    if(epoch!==ivNotify.epoch||auth.currentUser?.uid!==uid)return;
    ivNotify.error=true;ivNotify.ready=false;ivNotify.busy=false;
    ivNotifyStatus('Não foi possível carregar suas preferências. Tente novamente.',true);
    ivNotifySync();renderizarNotificacoes();
  });
}
document.getElementById('iv-notify-retry').addEventListener('click',()=>{if(auth.currentUser){ivNotifyStart(auth.currentUser);renderizarNotificacoes();}});
document.querySelectorAll('[name="iv-notify-pref"]').forEach(input=>input.addEventListener('change',async()=>{
  const uid=auth.currentUser?.uid,key=input.value,epoch=ivNotify.epoch,value=input.checked;
  if(!uid||uid!==ivNotify.uid||!ivNotify.ready||ivNotify.busy||!ivNotifyKeys.includes(key)){ivNotifySync();return;}
  ivNotify.busy=true;ivNotifyStatus('Salvando…');ivNotifySync();
  try{
    // Atualiza apenas a categoria escolhida; as demais podem ser editadas em outros dispositivos.
    await setDoc(doc(db,'notificationPreferences',uid),{[key]:value},{merge:true});
    if(epoch!==ivNotify.epoch||auth.currentUser?.uid!==uid)return;
    if(ivNotify.ready)ivNotifyStatus('Preferência salva.');
  }catch(error){
    if(epoch===ivNotify.epoch&&auth.currentUser?.uid===uid)ivNotifyStatus('Não foi possível salvar. Tente novamente.',true);
  }finally{
    if(epoch===ivNotify.epoch&&auth.currentUser?.uid===uid){ivNotify.busy=false;ivNotifySync();renderizarNotificacoes();}
  }
}));

// Public/private account preference. Existing followers retain access.
function ivPrivateSettingsSync(user=auth.currentUser){
 const field=document.getElementById('iv-private-options'),sw=document.getElementById('iv-private-switch'),status=document.getElementById('iv-private-status'),uid=user?.uid||'';
 if(uid!==ivPrivateSettings.uid){ivPrivateSettings.uid=uid;ivPrivateSettings.epoch++;ivPrivateSettings.busy=false;status.textContent='';status.removeAttribute('data-error');}
 const profile=uid?perfisUsuarios.get(uid):null;field.disabled=!uid||!profile||ivPrivateSettings.busy;
 if(!ivPrivateSettings.busy)sw.checked=profile?.privateAccount===true;
}
document.getElementById('iv-private-switch').addEventListener('change',async e=>{
 const uid=auth.currentUser?.uid,sw=e.target,field=document.getElementById('iv-private-options'),status=document.getElementById('iv-private-status');
 if(!uid||uid!==ivPrivateSettings.uid||field.disabled||ivPrivateSettings.busy)return;
 const value=sw.checked,epoch=ivPrivateSettings.epoch;
 if(!confirm(value?'Tornar sua conta privada? Seus seguidores atuais continuarão tendo acesso. Novos seguidores precisarão da sua aprovação.':'Tornar sua conta pública? Qualquer visitante poderá acessar suas publicações, Stories e destaques.')){ivPrivateSettingsSync();return;}
 ivPrivateSettings.busy=true;field.disabled=true;status.textContent='Salvando…';status.removeAttribute('data-error');
 try{await setDoc(doc(db,'usuarios',uid),{privateAccount:value,atualizadoEm:serverTimestamp()},{merge:true});if(epoch!==ivPrivateSettings.epoch||uid!==auth.currentUser?.uid)return;
 if(perfilAtual?.uid===uid)perfilAtual={...perfilAtual,privateAccount:value};if(perfisUsuarios.has(uid))perfisUsuarios.set(uid,{...perfisUsuarios.get(uid),privateAccount:value});status.textContent=value?'Conta privada.':'Conta pública.';ivPrivacyRefresh();}
 catch(err){if(epoch===ivPrivateSettings.epoch&&uid===auth.currentUser?.uid){status.textContent='Não foi possível salvar. Confira a conexão e as regras do Firebase.';status.dataset.error='true';}}
 finally{if(epoch===ivPrivateSettings.epoch&&uid===auth.currentUser?.uid){ivPrivateSettings.busy=false;ivPrivateSettingsSync();}}
});

// Pedidos de seguimento: documentos privados, consumidos atomicamente na aprovação.
function ivRequestRows(dir){
  if(!auth.currentUser||ivRequests.uid!==auth.currentUser.uid||!ivRequests.ready[dir])return [];
  return [...ivRequests[dir].entries()].filter(([uid])=>!ivBlocked(uid)).sort((a,b)=>(b[1].createdAt?.toMillis?.()||0)-(a[1].createdAt?.toMillis?.()||0));
}
function ivRequestsNotice(){
 const n=ivRequestRows('in').length;
 const visible=n>0&&ivNotify.uid===auth.currentUser?.uid&&ivNotify.ready&&ivNotify.values.followers!==false;
 const b=document.getElementById('iv-requests-notice');b.hidden=!visible;
 document.getElementById('iv-requests-notice-count').textContent=visible?String(n):'';
 return visible?n:0;
}
function ivRequestsStart(user){
 const uid=user?.uid||'',epoch=++ivRequests.epoch;
 ivRequests.stops.forEach(stop=>stop());Object.assign(ivRequests,{uid,stops:[],in:new Map(),out:new Map(),ready:{in:false,out:false},error:{in:false,out:false},busy:new Set(),tab:'in'});
 ivRequestsRender();ivRequestsNotice();
 if(!uid)return;
 for(const [dir,field,other] of [['in','targetUid','actorUid'],['out','actorUid','targetUid']]){
  const refresh=()=>{ivRequestsRender();followRender();renderizarNotificacoes();};
  ivRequests.stops.push(onSnapshot(query(collection(db,'followRequests'),where(field,'==',uid)),{includeMetadataChanges:true},snap=>{
   if(epoch!==ivRequests.epoch||auth.currentUser?.uid!==uid)return;
   if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
   ivRequests[dir]=new Map(snap.docs.map(d=>d.data()).filter(v=>typeof v[other]==='string').map(v=>[v[other],v]));
   ivRequests.ready[dir]=true;ivRequests.error[dir]=false;refresh();
  },err=>{if(epoch!==ivRequests.epoch||auth.currentUser?.uid!==uid)return;ivRequests[dir].clear();ivRequests.ready[dir]=false;ivRequests.error[dir]=true;refresh();console.warn('Solicitações:',err.code);}));
 }
}
function ivRequestsRender(){
 const $=id=>document.getElementById(id), list=$('iv-requests-list'),status=$('iv-requests-status');
 const active=!!auth.currentUser&&ivRequests.uid===auth.currentUser.uid,dir=ivRequests.tab,rows=ivRequestRows(dir);
 const n=ivRequestRows('in').length,m=ivRequestRows('out').length;
 $('iv-requests-menu-count').textContent=n?`${n} pendente${n===1?'':'s'}`:'Gerencie seus pedidos';
 $('iv-requests-in-count').textContent=n?`(${n})`:'';$('iv-requests-out-count').textContent=m?`(${m})`:'';
 document.querySelectorAll('[data-iv-requests-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ivRequestsTab===dir)));
 list.replaceChildren();$('iv-requests-retry').hidden=!active||!Object.values(ivRequests.error).some(Boolean);
 status.textContent=!active?'':ivRequests.error[dir]?'Não foi possível carregar as solicitações.':!ivRequests.ready[dir]?'Carregando solicitações…':rows.length?'':dir==='in'?'Nenhuma solicitação recebida.':'Nenhuma solicitação enviada.';
 for(const [uid] of rows){
  const row=document.createElement('div');row.className='iv-request-row';
  const link=document.createElement('button');link.type='button';link.className='follow-person-link';const avatar=document.createElement('span');avatar.className='follow-avatar';aplicarAvatar(avatar,uid);
  const info=document.createElement('span'),name=document.createElement('strong'),handle=document.createElement('small');name.textContent=obterNomePorUid(uid);handle.textContent=obterUsernamePorUid(uid)?'@'+obterUsernamePorUid(uid):'Membro da comunidade';info.append(name,handle);link.append(avatar,info);link.onclick=()=>window.showPage?.(publicProfileLink(uid));
  const actions=document.createElement('div');actions.className='iv-request-actions';
  for(const [action,label] of dir==='in'?[['accept','Aceitar'],['reject','Recusar']]:[['cancel','Cancelar']]){
   const b=document.createElement('button');b.type='button';b.className=action==='accept'?'iv-sec-primary':'iv-settings-action';b.textContent=label;b.disabled=ivRequests.busy.has(dir+':'+uid);b.onclick=()=>ivRequestAction(dir,uid,action);actions.append(b);
  }
  row.append(link,actions);list.append(row);
 }
}
async function ivRequestAction(dir,other,action){
 const me=auth.currentUser?.uid,epoch=ivRequests.epoch,key=dir+':'+other;
 if(!me||ivRequests.uid!==me||!other||other===me||ivBlocked(other)||!ivRequests.ready[dir]||ivRequests.busy.has(key))return;
 if(action!=='send'&&!ivRequests[dir].has(other))return;
 if((action==='send'||action==='accept')&&!ivModCanInteract())return;
 ivRequests.busy.add(key);ivRequestsRender();followRender();
 const actor=dir==='in'?other:me,target=dir==='in'?me:other,id=followEdgeId(actor,target),ref=doc(db,'followRequests',id);
 const valid=()=>epoch===ivRequests.epoch&&auth.currentUser?.uid===me;
 try{
  if(action==='send'){const b=writeBatch(db);b.set(ref,{actorUid:actor,targetUid:target,createdAt:serverTimestamp()});await ivSpamCommit(b,me,'follow',ref);}
  else if(action==='accept')await runTransaction(db,async tx=>{const pending=await tx.get(ref);if(!pending.exists())throw new Error('Pedido indisponível');tx.set(doc(db,'seguidores',id),{seguidorUid:actor,seguidoUid:target,criadoEm:serverTimestamp()});tx.set(doc(db,'notificacoesSeguidores',actor,'itens','accepted~'+target),{destinatarioUid:actor,atorUid:target,tipo:'solicitacao_aceita',lida:false,criadoEm:serverTimestamp()});tx.delete(ref);});
  else await deleteDoc(ref);
  if(!valid())return;
  mostrarMensagem(({send:'Solicitação enviada.',accept:'Solicitação aceita.',reject:'Solicitação recusada.',cancel:'Solicitação cancelada.'})[action]);
 }catch(error){if(valid()){mostrarMensagem(error.ivSpamError?error.message:'Não foi possível alterar a solicitação. Atualize a página e tente novamente.','erro');console.warn('Solicitação:',error.code||error.message);}}
 finally{if(valid()){ivRequests.busy.delete(key);ivRequestsRender();followRender();renderizarNotificacoes();}}
}
document.querySelectorAll('[data-iv-requests-tab]').forEach(b=>b.addEventListener('click',()=>{ivRequests.tab=b.dataset.ivRequestsTab;ivRequestsRender();}));
document.getElementById('iv-requests-retry').onclick=()=>ivRequestsStart(auth.currentUser);
document.getElementById('iv-requests-notice').onclick=()=>{if(!auth.currentUser)return;window.closeNotifications?.();ivRequests.tab='in';ivRequestsRender();ivSettingsNavigate('configuracoes/solicitacoes');};
document.addEventListener('site:pagechange',ivRequestsRender);

// Exportação pessoal: leitura direta do servidor, com escopo fixo à conta autenticada.
const ivExport = (()=>{
  const $=id=>document.getElementById(id),form=$('iv-export-form'),submit=$('iv-export-submit'),cancel=$('iv-export-cancel'),status=$('iv-export-status'),progress=$('iv-export-progress');
  const MAX_ITEMS=500,MAX_BYTES=30_000_000,encoder=new TextEncoder();
  let generation=0,busy=false,url='',owner='';
  const download=document.createElement('a');download.className='iv-settings-action iv-export-download';download.textContent='Baixar arquivo JSON';download.hidden=true;status.after(download);
  function message(text='',error=false){status.textContent=text;status.hidden=!text;status.dataset.error=String(error);}
  function revoke(){if(url)URL.revokeObjectURL(url);url='';download.hidden=true;download.removeAttribute('href');download.removeAttribute('download');}
  function controls(running){busy=running;form.querySelectorAll('input').forEach(x=>x.disabled=running);submit.disabled=running;cancel.hidden=!running;progress.hidden=!running;submit.textContent=running?'Preparando…':'Preparar download';}
  function reset(){generation++;revoke();form.reset();controls(false);progress.removeAttribute('value');message();}
  function identity(user){if(owner!== (user?.uid||'')){owner=user?.uid||'';reset();}form.elements.namedItem('username').value=user?.email||'';submit.disabled=busy||!user||!user.email||!user.providerData.some(x=>x.providerId==='password');}
  function normalize(value){if(value instanceof Timestamp)return value.toDate().toISOString();if(value instanceof Date)return value.toISOString();if(Array.isArray(value))return value.map(normalize);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,normalize(v)]));return value;}
  function select(data,fields){return Object.fromEntries(fields.filter(k=>Object.prototype.hasOwnProperty.call(data,k)).map(k=>[k,data[k]]));}
  function withoutMedia(data){const result={...data};for(const k of ['foto','photo','imagem','imagens','photoURL'])delete result[k];return result;}
  async function run(e){
    e.preventDefault();const user=auth.currentUser;
    if(busy||!user||!user.email||!user.providerData.some(x=>x.providerId==='password')||!form.reportValidity())return;
    const categories=new Set([...form.querySelectorAll('input[name=categories]:checked')].map(x=>x.value));
    if(!categories.size){message('Selecione pelo menos uma categoria.',true);return;}
    const includeMedia=form.elements.namedItem('media').checked;
    let password=form.elements.namedItem('current').value;form.elements.namedItem('current').value='';
    const token=++generation,uid=user.uid,valid=()=>token===generation&&auth.currentUser?.uid===uid;
    const guard=()=>{if(!valid())throw new Error('export-cancelled');};
    revoke();controls(true);progress.removeAttribute('value');message('Confirmando sua identidade…');
    let used=0;
    const result={formato:'inovacao-verde-dados-v1',geradoEm:new Date().toISOString(),contaUid:uid,imagensSolicitadas:includeMedia,dados:{},relatorio:{secoes:{},limites:{itensPorSecao:MAX_ITEMS,bytesAproximados:MAX_BYTES},foraDoEscopo:['Comentários, respostas, reações e visualizações realizadas','Denúncias e registros internos de moderação','Registros excluídos ou inacessíveis','Dados de outros navegadores'],observacao:'Dados consultados no servidor em momentos diferentes; não constituem uma cópia integral de todos os dados tratados pelo serviço.'}};
    function section(key){return result.relatorio.secoes[key]={exportados:0,parcial:false,imagensOmitidas:0,falhas:0};}
    function append(key,info,value){guard();let data=normalize(value);if(!includeMedia)data=withoutMedia(data);let size=encoder.encode(JSON.stringify(data)).length+2;
      if(used+size>MAX_BYTES-150000){const smaller=withoutMedia(data);const reduced=encoder.encode(JSON.stringify(smaller)).length+2;if(reduced<size){data=smaller;size=reduced;info.imagensOmitidas++;info.parcial=true;}}
      if(used+size>MAX_BYTES-150000){info.parcial=true;info.limite='Tamanho máximo do arquivo';return false;}
      result.dados[key].push(data);used+=size;info.exportados++;return true;
    }
    async function single(key,path,fields=null,check=null){const info=section(key);result.dados[key]=[];try{guard();const snap=await getDocFromServer(doc(db,...path));guard();if(snap.exists()){const data=snap.data();if(check&&!check(data))throw new Error('owner-mismatch');append(key,info,fields?select(data,fields):data);}}catch(err){guard();info.parcial=true;info.falhas++;info.motivo='Não foi possível ler este registro.';}}
    async function rows(key,path,field=null,fields=null,extra=null){
      const info=section(key);result.dados[key]=[];let cursor=null,seen=0;const pageSize=key==='publicacoes'?15:50;
      try{while(seen<MAX_ITEMS){guard();const requested=Math.min(pageSize,MAX_ITEMS-seen);const constraints=[...(field?[where(field,'==',uid)]:[]),orderBy(documentId()),...(cursor?[startAfter(cursor)]:[]),limit(requested)];const snap=await getDocsFromServer(query(collection(db,...path),...constraints));guard();if(!snap.docs.length)break;
        for(const entry of snap.docs){guard();seen++;const raw=entry.data();if(field&&raw[field]!==uid){info.parcial=true;info.falhas++;continue;}
          let value={...(fields?select(raw,fields):raw),id:entry.id};if(extra){try{value=await extra(entry,value);guard();}catch(error){guard();info.falhas++;info.parcial=true;value.midiaIndisponivel=true;}}
          if(!append(key,info,value))return;
        }
        if(snap.docs.length<requested)break;
        cursor=snap.docs[snap.docs.length-1];
        if(seen>=MAX_ITEMS){info.parcial=true;info.limite='Limite de 500 registros atingido; pode haver mais.';break;}
      }}catch(err){guard();info.parcial=true;info.falhas++;info.motivo='Consulta não concluída. Confira a conexão e as permissões.';}
    }
    try{
      await reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email,password));password='';guard();
      const steps=[];
      if(categories.has('perfil'))steps.push(['Perfil e preferências',async()=>{
        const info=section('autenticacao');result.dados.autenticacao=[];append('autenticacao',info,{uid,email:user.email,emailVerificado:user.emailVerified,nome:user.displayName,criadoEm:user.metadata?.creationTime,ultimoAcesso:user.metadata?.lastSignInTime});
        await single('perfil',['usuarios',uid],['nome','username','foto','criadoEm','atualizadoEm','bio','interesses','link','capaVersao','mentionPolicy','commentPolicy','privateAccount']);
        if(includeMedia)await single('capa',['capasPerfis',uid],['versao','imagem']);
        await single('moderacao',['accountModeration',uid],['status','reason','until','updatedAt']);
        await single('preferenciasNotificacoes',['notificationPreferences',uid],['likes','comments','mentions','followers','stories']);
        for(const kind of Object.keys(IV_SPAM_SECONDS))await single('limite_'+kind,['antiSpam',uid,'limits',kind],['at','source']);
      }]);
      if(categories.has('conteudo'))steps.push(['Publicações, Stories e destaques',async()=>{
        await rows('publicacoes',['posts'],'uid',['uid','autor','titulo','texto','imagem','imagens','criadoEm']);
        await rows('stories',['stories'],'uid',['uid','createdAt'],async(entry,value)=>{
          guard();const snap=await getDocFromServer(doc(db,'storyMedia',entry.id));guard();if(!snap.exists()||snap.data().uid!==uid)throw new Error('media-unavailable');return {...value,...select(snap.data(),['kind','text','photo','color','bold','position','postId'])};
        });
        await rows('destaques',['storyHighlights'],'uid',['uid','title','createdAt']);
      }]);
      if(categories.has('conexoes'))steps.push(['Conexões e solicitações',async()=>{
        await rows('seguidores',['seguidores'],'seguidoUid',['seguidorUid','seguidoUid','criadoEm']);
        await rows('seguindo',['seguidores'],'seguidorUid',['seguidorUid','seguidoUid','criadoEm']);
        await rows('solicitacoesRecebidas',['followRequests'],'targetUid',['actorUid','targetUid','createdAt']);
        await rows('solicitacoesEnviadas',['followRequests'],'actorUid',['actorUid','targetUid','createdAt']);
        await rows('contasBloqueadas',['userBlocks'],'actorUid',['actorUid','targetUid','createdAt']);
      }]);
      if(categories.has('avisos'))steps.push(['Notificações recebidas',async()=>{
        await rows('notificacoes',['notificacoes',uid,'itens'],null,['destinatarioUid','atorUid','tipo','postId','comentarioId','respostaId','storyId','titulo','texto','lida','criadoEm']);
        await rows('notificacoesSeguidores',['notificacoesSeguidores',uid,'itens'],null,['destinatarioUid','atorUid','tipo','lida','criadoEm']);
      }]);
      if(categories.has('local'))steps.push(['Dados deste navegador',async()=>{
        const info=section('navegador');result.dados.navegador=[];append('navegador',info,{publicacoesSalvas:[...lerSalvos()].filter(x=>typeof x==='string'),pesquisasRecentes:ivSearchHistory()});
      }]);
      progress.max=steps.length;progress.value=0;
      for(let i=0;i<steps.length;i++){guard();message(`Preparando ${i+1} de ${steps.length}: ${steps[i][0]}…`);await steps[i][1]();guard();progress.value=i+1;}
      guard();const json=JSON.stringify(result);const blob=new Blob([json],{type:'application/json;charset=utf-8'});if(blob.size>MAX_BYTES)throw new Error('size-limit');
      const partial=Object.values(result.relatorio.secoes).some(x=>x.parcial);url=URL.createObjectURL(blob);download.href=url;download.download=`inovacao-verde-meus-dados-${new Date().toISOString().slice(0,10)}.json`;download.hidden=false;
      message(partial?'Arquivo preparado com limitações. Confira o relatório incluído antes de usar os dados.':'Arquivo preparado. Clique abaixo para baixar.');
    }catch(error){if(valid()){message(error.message==='size-limit'?'O arquivo excedeu o limite. Desmarque imagens ou selecione menos categorias.':ivSecError(error),true);}}
    finally{password='';if(valid()){controls(false);identity(auth.currentUser);}}
  }
  form.addEventListener('submit',run);cancel.addEventListener('click',()=>{reset();identity(auth.currentUser);message('Exportação cancelada.');});
  document.addEventListener('site:pagechange',e=>{if(e.detail.route!=='configuracoes/dados')reset();identity(auth.currentUser);});
  onAuthStateChanged(auth,user=>{reset();identity(user);});
  controls(false);identity(auth.currentUser);
  return {reset,identity};
})();

// Exclusão autenticada: dados principais + solicitação privada de revisão residual.
const ivAccountDeletion=(()=>{
 const $=id=>document.getElementById(id), dialog=$('iv-delete-dialog'), form=$('iv-delete-form'), open=$('iv-delete-open'), submit=$('iv-delete-submit'), cancel=$('iv-delete-cancel'), status=$('iv-delete-status');
 let busy=false, owner='', started=false;
 const eligible=u=>!!u?.email&&u.providerData.some(p=>p.providerId==='password')&&!usuarioEhAdmin(u);
 function message(t='',error=false){status.textContent=t;status.hidden=!t;status.dataset.error=String(error);}
 function sync(){const u=auth.currentUser;open.disabled=busy||!eligible(u);$('iv-delete-unavailable').hidden=!u||!usuarioEhAdmin(u);submit.disabled=busy||!eligible(u)||form.elements.namedItem('confirm').value.trim()!=='EXCLUIR'||!form.elements.namedItem('current').value;cancel.disabled=busy;}
 function reset(){form.reset();form.elements.namedItem('username').value=auth.currentUser?.email||'';message();sync();}
 function controls(v){busy=v;form.querySelectorAll('input').forEach(x=>x.disabled=v);submit.textContent=v?'Excluindo…':'Excluir definitivamente';sync();}
 open.onclick=()=>{if(busy||!eligible(auth.currentUser))return;reset();dialog.showModal();};
 cancel.onclick=()=>{if(!busy)dialog.close();}; dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();}); dialog.addEventListener('close',()=>{if(!busy)reset();});form.addEventListener('input',sync);
 form.addEventListener('submit',async e=>{
  e.preventDefault();const u=auth.currentUser;if(busy||!eligible(u)||!form.reportValidity()||form.elements.namedItem('confirm').value.trim()!=='EXCLUIR')return;
  const uid=u.uid, guard=()=>{if(auth.currentUser?.uid!==uid)throw Error('session-changed');};let password=form.elements.namedItem('current').value;form.elements.namedItem('current').value='';started=false;controls(true);message('Confirmando sua identidade…');
  const marker=doc(db,'accountDeletionRequests',uid);
  async function rows(path,field,remove){for(let i=0;i<200;i++){guard();const snap=await getDocsFromServer(query(collection(db,...path),...(field?[where(field,'==',uid)]:[]),limit(20)));guard();if(!snap.docs.length)return;for(const entry of snap.docs){guard();if(field&&entry.data()[field]!==uid)throw Error('owner-mismatch');await remove(entry);}}throw Error('cleanup-limit');}
  async function single(path){guard();const ref=doc(db,...path),snap=await getDocFromServer(ref);guard();if(snap.exists())await deleteDoc(ref);}
  try{
   await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,password));password='';guard();await u.getIdToken(true);guard();
   const prior=await getDocFromServer(marker);guard();if(!prior.exists())await setDoc(marker,{uid,createdAt:serverTimestamp()});started=true;guard();
   message('Removendo publicações…');await rows(['posts'],'uid',x=>deleteDoc(x.ref));
   message('Removendo Stories e destaques…');await rows(['stories'],'uid',async x=>{const b=writeBatch(db);b.delete(doc(db,'storyHighlights',x.id));b.delete(doc(db,'storyMedia',x.id));b.delete(x.ref);await b.commit();});await rows(['storyHighlights'],'uid',x=>deleteDoc(x.ref));
   message('Removendo conexões e pedidos…');for(const [path,field] of [['seguidores','seguidorUid'],['seguidores','seguidoUid'],['followRequests','actorUid'],['followRequests','targetUid'],['userBlocks','actorUid']])await rows([path],field,x=>deleteDoc(x.ref));
   message('Removendo preferências e avisos…');await rows(['notificacoes',uid,'itens'],null,x=>deleteDoc(x.ref));await rows(['notificacoesSeguidores',uid,'itens'],null,x=>deleteDoc(x.ref));await single(['notificationPreferences',uid]);await single(['capasPerfis',uid]);
   message('Removendo perfil…');guard();const profile=await getDocFromServer(doc(db,'usuarios',uid));guard();if(profile.exists()){const b=writeBatch(db);const handle=profile.data().usernameKey;if(typeof handle==='string'&&/^[a-z0-9._-]{3,24}$/.test(handle)){const ref=doc(db,'usernames',handle),reservation=await getDocFromServer(ref);guard();if(reservation.exists()&&reservation.data().uid===uid)b.delete(ref);}b.delete(profile.ref);await b.commit();}
   guard();message('Removendo registros de limites…');for(const kind of Object.keys(IV_SPAM_SECONDS))await single(['antiSpam',uid,'limits',kind]);
   guard();message('Excluindo o acesso à conta…');await deleteUser(u);
   try{for(const key of [`iv-salvos:${uid}`,`iv-search-history:${uid}`,`iv-stories-seen:${uid}`])localStorage.removeItem(key);}catch{}
   controls(false);dialog.close();window.showPage?.('perfil');mostrarMensagem('Conta de acesso excluída. A equipe deverá revisar os registros residuais.');
  }catch(err){if(auth.currentUser?.uid===uid){message(started?'Exclusão não concluída. Alguns dados já podem ter sido removidos. Entre com a senha e tente novamente. A equipe tem um registro do pedido.':ivSecError(err),true);}else if(dialog.open){controls(false);dialog.close();}}
  finally{password='';controls(false);sync();}
 });
 onAuthStateChanged(auth,u=>{if(owner!==(u?.uid||'')){owner=u?.uid||'';if(!busy){if(dialog.open)dialog.close();reset();}}sync();});sync();
 return {isBusy:()=>busy};
})();

onAuthStateChanged(auth,ivModStart);

// Entrada direta do painel, inclusive ao abrir um favorito.
if(location.hash==="#admin") abrirAdminModal();
