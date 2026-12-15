import { useEffect, useState } from 'react';
import { Activity, AlertCircle, BarChart3, Boxes, CheckCircle2, Clock3, Eye, EyeOff, LayoutDashboard, LogOut, Menu, PackageCheck, RefreshCw, ShieldCheck, Users, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from './lib/supabase';

const fmt = new Intl.NumberFormat('pt-BR');
const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  async function submit(e) {
    e.preventDefault(); setNotice(null);
    if (!isSupabaseConfigured) { setNotice({type:'error', text:'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nas variáveis de ambiente.'}); return; }
    setBusy(true);
    try {
      if (mode === 'login') {
        const {error} = await supabase.auth.signInWithPassword({email,password}); if (error) throw error;
      } else if (mode === 'signup') {
        const {error} = await supabase.auth.signUp({email,password,options:{data:{full_name:name}}}); if (error) throw error;
        setNotice({type:'success',text:'Cadastro enviado. Confira seu e-mail para confirmar a conta, se a confirmação estiver habilitada.'});
      } else {
        const {error} = await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin}); if (error) throw error;
        setNotice({type:'success',text:'Se o e-mail estiver cadastrado, você receberá o link de recuperação.'});
      }
    } catch(err) { setNotice({type:'error',text:err.message || 'Não foi possível concluir.'}); }
    finally { setBusy(false); }
  }
  return <main className="auth-layout">
    <section className="auth-brand"><div className="brand-mark"><Boxes size={25}/></div><div className="brand-copy"><span>OPERAÇÕES LOGÍSTICAS</span><h1>Produtividade<br/><em>WMS</em></h1><p>Visibilidade operacional. Decisões mais rápidas. Resultados melhores.</p></div><div className="brand-bottom"><i className="live-dot"/> Plataforma de gestão operacional</div></section>
    <section className="auth-panel"><div className="auth-card"><div className="eyebrow">ÁREA RESTRITA</div><h2>{mode==='login'?'Acesse sua operação':mode==='signup'?'Criar acesso':'Recuperar senha'}</h2><p className="muted">{mode==='login'?'Entre com suas credenciais para continuar.':mode==='signup'?'Solicite seu acesso à plataforma.':'Informe seu e-mail para receber o link de redefinição.'}</p>
      <form className="auth-form" onSubmit={submit}>
        {mode==='signup' && <label>Nome completo<input value={name} onChange={e=>setName(e.target.value)} placeholder="Seu nome" required/></label>}
        <label>E-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@empresa.com" required autoComplete="email"/></label>
        {mode!=='forgot' && <label>Senha<div className="password-wrap"><input type={show?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" minLength={6} required/><button type="button" className="icon-button password-toggle" onClick={()=>setShow(!show)} aria-label="Mostrar senha">{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>}
        {notice && <div className={'notice '+notice.type}><AlertCircle size={17}/>{notice.text}</div>}
        <button className="primary-button" disabled={busy}>{busy?'Aguarde...':mode==='login'?'Entrar na plataforma':mode==='signup'?'Criar cadastro':'Enviar link de recuperação'}</button>
      </form>
      <div className="auth-links">{mode==='login'?<><button onClick={()=>{setMode('forgot');setNotice(null)}}>Esqueci minha senha</button><span>•</span><button onClick={()=>{setMode('signup');setNotice(null)}}>Solicitar cadastro</button></>:<button onClick={()=>{setMode('login');setNotice(null)}}>Voltar para o login</button>}</div>
      <div className="secure-note"><ShieldCheck size={16}/> Acesso protegido pelo Supabase Auth</div>
    </div></section>
  </main>;
}

function Stat({label,value,detail,icon:Icon,tone=''}) { return <article className="stat-card"><div className={'stat-icon '+tone}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div></article>; }

function Dashboard({session,profile}) {
  const [section,setSection]=useState('overview');
  const [activities,setActivities]=useState([]);
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [error,setError]=useState('');
  const [mobile,setMobile]=useState(false);
  const admin=profile?.role==='admin';
  const display=profile?.full_name || session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'Operador';
  const nav=[{id:'overview',label:'Visão geral',icon:LayoutDashboard},{id:'activities',label:'Atividades',icon:Activity},...(admin?[{id:'team',label:'Equipe',icon:Users}]:[])];

  async function load() {
    if(!supabase)return;
    setRefreshing(true);setError('');
    const {data,error:err}=await supabase.from('activities').select('id,activity_type,quantity,started_at,ended_at,status,notes,profiles(full_name)').order('started_at',{ascending:false}).limit(100);
    if(err)setError(err.message);else setActivities(data||[]);
    setLoading(false);setRefreshing(false);
  }
  useEffect(()=>{load()},[]);
  const done=activities.filter(a=>a.status==='completed');
  const units=done.reduce((s,a)=>s+Number(a.quantity||0),0);
  const mins=done.map(a=>a.started_at&&a.ended_at?(new Date(a.ended_at)-new Date(a.started_at))/60000:0).filter(n=>n>0);
  const avg=mins.length?Math.round(mins.reduce((a,b)=>a+b,0)/mins.length):0;
  async function logout(){await supabase.auth.signOut()}
  return <div className="app-shell">
    <aside className={'sidebar '+(mobile?'mobile-open':'')}><div className="sidebar-brand"><div className="brand-mark small"><Boxes size={20}/></div><div><strong>PRODUTIVIDADE</strong><span>WMS CONTROL</span></div><button className="icon-button close-nav" onClick={()=>setMobile(false)}><X/></button></div><div className="workspace-label">WORKSPACE</div><nav>{nav.map(n=><button key={n.id} className={'nav-link '+(section===n.id?'active':'')} onClick={()=>{setSection(n.id);setMobile(false)}}><n.icon size={18}/>{n.label}</button>)}</nav><div className="sidebar-bottom"><div className="system-status"><i className="live-dot"/> Sistema conectado</div><div className="user-mini"><div className="avatar">{display.slice(0,1).toUpperCase()}</div><div className="user-mini-info"><strong>{display}</strong><span>{admin?'Administrador':'Operador'}</span></div><button className="icon-button" onClick={logout} title="Sair"><LogOut size={17}/></button></div></div></aside>
    {mobile&&<button className="nav-backdrop" onClick={()=>setMobile(false)} aria-label="Fechar menu"/>}
    <main className="main-area"><header className="topbar"><div className="topbar-left"><button className="icon-button menu-toggle" onClick={()=>setMobile(true)}><Menu/></button><div><div className="breadcrumb">WMS <span>/</span> {nav.find(n=>n.id===section)?.label}</div><h2>{section==='overview'?'Painel de produtividade':section==='activities'?'Atividades operacionais':'Equipe'}</h2></div></div><div className="topbar-right"><span className="today">{dateFmt.format(new Date())}</span><div className="avatar">{display.slice(0,1).toUpperCase()}</div></div></header>
      <div className="page-content">
        {error&&<div className="notice error"><AlertCircle size={17}/>Não foi possível carregar as atividades: {error}. Verifique se o SQL foi executado.</div>}
        {section==='overview'&&<>
          <div className="welcome-row"><div><div className="eyebrow">ACOMPANHAMENTO OPERACIONAL</div><h1>Olá, {display.split(' ')[0]} <span className="wave">✦</span></h1><p className="muted">Confira os indicadores e o andamento da operação.</p></div><button className="secondary-button" onClick={load} disabled={refreshing}><RefreshCw size={16} className={refreshing?'spin':''}/> Atualizar dados</button></div>
          <div className="stats-grid"><Stat label="Atividades registradas" value={fmt.format(activities.length)} detail="Últimos 100 registros" icon={Activity}/><Stat label="Atividades concluídas" value={fmt.format(done.length)} detail="Com status concluído" icon={CheckCircle2} tone="green"/><Stat label="Unidades movimentadas" value={fmt.format(units)} detail="Quantidade informada" icon={PackageCheck} tone="purple"/><Stat label="Tempo médio" value={avg?avg+' min':'—'} detail="Por atividade concluída" icon={Clock3} tone="orange"/></div>
          <div className="content-grid"><section className="panel"><div className="panel-heading"><div><h3>Atividades recentes</h3><p>Últimos lançamentos da operação</p></div><button className="text-button" onClick={()=>setSection('activities')}>Ver todas ↗</button></div>
            {loading?<div className="empty-state"><RefreshCw className="spin"/>Carregando atividades...</div>:activities.length?<div className="table-wrap"><table><thead><tr><th>Atividade</th><th>Operador</th><th>Quantidade</th><th>Status</th></tr></thead><tbody>{activities.slice(0,6).map(a=><tr key={a.id}><td><strong>{a.activity_type}</strong><small>{new Date(a.started_at).toLocaleString('pt-BR')}</small></td><td>{a.profiles?.full_name||'—'}</td><td>{fmt.format(a.quantity||0)}</td><td><Status value={a.status}/></td></tr>)}</tbody></table></div>:<Empty/>}</section>
            <section className="panel side-panel"><div className="panel-heading"><div><h3>Resumo da operação</h3><p>Indicadores do período carregado</p></div><BarChart3 size={19}/></div><div className="summary-line"><span>Taxa de conclusão</span><strong>{activities.length?Math.round(done.length/activities.length*100):0}%</strong></div><div className="progress-track"><div className="progress-fill" style={{width:(activities.length?done.length/activities.length*100:0)+'%'}}/></div><div className="summary-foot"><span>{done.length} concluídas</span><span>{activities.length-done.length} outras</span></div><div className="side-divider"/><div className="integration-card"><div className="integration-icon"><ShieldCheck size={19}/></div><div><strong>Banco de dados seguro</strong><span>Autenticação e permissões via Supabase</span></div><CheckCircle2 size={17} className="check-green"/></div></section></div>
        </>}
        {section==='activities'&&<section className="panel full-panel"><div className="panel-heading"><div><h3>Histórico de atividades</h3><p>Registros disponíveis conforme sua permissão.</p></div><button className="secondary-button" onClick={load} disabled={refreshing}><RefreshCw size={16}/> Atualizar</button></div>{loading?<div className="empty-state">Carregando...</div>:activities.length?<div className="table-wrap"><table><thead><tr><th>Atividade</th><th>Operador</th><th>Início</th><th>Fim</th><th>Quantidade</th><th>Status</th></tr></thead><tbody>{activities.map(a=><tr key={a.id}><td><strong>{a.activity_type}</strong>{a.notes&&<small>{a.notes}</small>}</td><td>{a.profiles?.full_name||'—'}</td><td>{a.started_at?new Date(a.started_at).toLocaleString('pt-BR'):'—'}</td><td>{a.ended_at?new Date(a.ended_at).toLocaleString('pt-BR'):'—'}</td><td>{fmt.format(a.quantity||0)}</td><td><Status value={a.status}/></td></tr>)}</tbody></table></div>:<Empty/>}</section>}
        {section==='team'&&<section className="panel full-panel"><div className="panel-heading"><div><h3>Gestão de equipe</h3><p>Contas e perfis cadastrados no WMS.</p></div><Users size={20}/></div><div className="notice info"><ShieldCheck size={17}/>Os perfis são controlados com segurança pela tabela profiles. Para promover um usuário a administrador, use o SQL de administração no Supabase.</div><p className="muted">Cadastre os usuários pela tela de acesso. Depois, o administrador poderá atribuir o perfil adequado no banco.</p></section>}
        <footer className="page-footer"><span>PRODUTIVIDADE WMS</span><span>Gestão operacional • {new Date().getFullYear()}</span></footer>
      </div>
    </main>
  </div>;
}
function Status({value}) {const label=value==='completed'?'Concluída':value==='in_progress'?'Em andamento':'Cancelada';return <span className={'status-pill '+value}>{label}</span>}
function Empty(){return <div className="empty-state"><Boxes size={26}/><strong>Nenhuma atividade cadastrada</strong><span>Os registros aparecerão aqui quando forem lançados no banco.</span></div>}

export default function App(){
  const [session,setSession]=useState(null);
  const [profile,setProfile]=useState(null);
  const [checking,setChecking]=useState(true);
  useEffect(()=>{
    if(!isSupabaseConfigured){setChecking(false);return}
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setChecking(false)});
    const {data:listener}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);if(!next)setProfile(null);setChecking(false)});
    return ()=>listener.subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    let active=true;
    async function loadProfile(){
      if(!session?.user){setProfile(null);return}
      const {data}=await supabase.from('profiles').select('id,full_name,role').eq('id',session.user.id).maybeSingle();
      if(active)setProfile(data||{id:session.user.id,full_name:session.user.user_metadata?.full_name,role:'operator'});
    }
    loadProfile();return ()=>{active=false};
  },[session]);
  if(checking)return <div className="loading-screen"><div className="brand-mark"><Boxes size={24}/></div><span>Carregando ambiente WMS...</span></div>;
  if(!session)return <AuthScreen/>;
  return <Dashboard session={session} profile={profile}/>;
}