import React, { useEffect, useMemo, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Search, Plus, Store, ShieldCheck, UserRound, LogOut, Heart, MapPin, MessageCircle, CreditCard, CheckCircle, Clock, XCircle, LayoutDashboard, Package, Menu, X, UploadCloud, AlertCircle, Bell, Check, Flag, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && anon ? createClient(url, anon) : null;
const money = n => `$${Number(n || 0).toFixed(2)}`;
const categories = ['Vehicles & Transport','Electronics','Property & Rentals','Furniture & Household','Building Materials','Agriculture & Food','Fashion & Clothing','Professional Services','Repairs & Maintenance','Education','Beauty & Wellness','Other'];

function App(){
 const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[items,setItems]=useState([]),[tab,setTab]=useState('market'),[authOpen,setAuthOpen]=useState(false),[authMode,setAuthMode]=useState('login'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[query,setQuery]=useState(''),[category,setCategory]=useState('All categories'),[showForm,setShowForm]=useState(false),[showSeller,setShowSeller]=useState(false),[payments,setPayments]=useState([]),[applications,setApplications]=useState([]),[adminListings,setAdminListings]=useState([]),[adminUsers,setAdminUsers]=useState([]),[promotion,setPromotion]=useState(null),[promoRedemptions,setPromoRedemptions]=useState(0),[promoPublic,setPromoPublic]=useState(false),[menuOpen,setMenuOpen]=useState(false),[selectedListing,setSelectedListing]=useState(null),[favouriteIds,setFavouriteIds]=useState([]),[notifications,setNotifications]=useState([]);
 const feedSequence=useRef(0);
 const configured=!!supabase;
 const tell=m=>{setNotice(m);setTimeout(()=>setNotice(''),5000)};
 useEffect(()=>{if(!supabase)return;supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(!supabase)return;supabase.from('promotion_settings').select('enabled').eq('id',1).maybeSingle().then(({data})=>setPromoPublic(!!data?.enabled))},[]);
 useEffect(()=>{if(!supabase)return;const refresh=()=>{if(document.visibilityState==='visible')loadListings()};loadListings();const interval=setInterval(refresh,60000);window.addEventListener('focus',refresh);return()=>{clearInterval(interval);window.removeEventListener('focus',refresh);feedSequence.current++}},[session?.user?.id]);
 useEffect(()=>{if(!supabase)return;if(session?.user){loadProfile();}else{setProfile(null)}},[session]);
 useEffect(()=>{if(profile?.role==='owner')loadAdmin()},[profile]);
 useEffect(()=>{if(session?.user){loadFavourites();loadNotifications();supabase.rpc('create_subscription_expiry_notice').then(({error})=>{if(error)console.warn('Subscription reminder check:',error.message);loadNotifications()})}else{setFavouriteIds([]);setNotifications([]);if(tab==='favourites'||tab==='notifications')setTab('market')}},[session]);
 async function loadListings(){
  const seq=++feedSequence.current;
  const {data,error}=await supabase.rpc('zh_marketplace_feed');
  if(seq!==feedSequence.current)return;
  if(error){tell(`Could not load marketplace advertisements: ${error.message}`);setItems([]);setSelectedListing(null);return}
  const visible=Array.isArray(data)?data:[];
  // Batch ratings: no separate query per advertisement. If the rating service
  // is temporarily unavailable, keep the marketplace feed usable.
  const sellers=[...new Set(visible.map(item=>item.seller_id).filter(Boolean))];
  let enriched=visible;
  if(sellers.length){
    try{
      const {data:ratings,error:ratingError}=await supabase.rpc('zh_seller_rating_summaries',{p_seller_ids:sellers});
      if(!ratingError&&Array.isArray(ratings)){
        const bySeller=new Map(ratings.map(row=>[row.seller_id,row]));
        enriched=visible.map(item=>({...item,seller_rating:bySeller.get(item.seller_id)||null}));
      }
    }catch{}
  }
  if(seq!==feedSequence.current)return;
  setItems(enriched);setSelectedListing(prev=>prev?(enriched.find(item=>item.id===prev.id)||null):null)
 }
 async function loadProfile(){if(!session?.user)return;const {data,error}=await supabase.from('profiles').select('*').eq('id',session.user.id).single();if(error){tell(error.message);return}setProfile(data)}
 async function loadFavourites(){const {data,error}=await supabase.from('favourites').select('listing_id').eq('user_id',session.user.id);if(error){tell(`Could not load your favourites: ${error.message}`);return}setFavouriteIds((data||[]).map(row=>row.listing_id))}
 async function loadNotifications(){if(!session?.user)return;const {data,error}=await supabase.from('notifications').select('id,title,body,read_at,created_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(50);if(error){tell(`Could not load notifications: ${error.message}`);return}setNotifications(data||[])}
 async function markNotificationRead(id){const {error}=await supabase.from('notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('user_id',session.user.id);if(error){tell(`Could not update notification: ${error.message}`);return}setNotifications(rows=>rows.map(row=>row.id===id?{...row,read_at:new Date().toISOString()}:row))}
 async function markAllNotificationsRead(){const unread=notifications.filter(n=>!n.read_at).map(n=>n.id);if(!unread.length)return;const {error}=await supabase.from('notifications').update({read_at:new Date().toISOString()}).in('id',unread).eq('user_id',session.user.id);if(error){tell(`Could not mark notifications as read: ${error.message}`);return}setNotifications(rows=>rows.map(row=>({...row,read_at:row.read_at||new Date().toISOString()})));tell('All notifications marked as read.')}
 async function toggleFavourite(listingId){if(!session?.user){setAuthMode('login');setAuthOpen(true);tell('Sign in to save advertisements to your favourites.');return}const saved=favouriteIds.includes(listingId);if(saved){const {error}=await supabase.from('favourites').delete().eq('user_id',session.user.id).eq('listing_id',listingId);if(error){tell(`Could not remove favourite: ${error.message}`);return}setFavouriteIds(ids=>ids.filter(id=>id!==listingId));tell('Removed from your favourites.')}else{const {error}=await supabase.from('favourites').insert({user_id:session.user.id,listing_id:listingId});if(error){tell(`Could not save favourite: ${error.message}`);return}setFavouriteIds(ids=>ids.includes(listingId)?ids:[...ids,listingId]);tell('Advertisement saved to your favourites.')}}
 async function loadAdmin(){const [a,p,u,c,r,l]=await Promise.all([supabase.from('seller_applications').select('*, profiles!seller_applications_user_id_fkey(full_name,email,phone,town)').order('created_at',{ascending:false}),supabase.from('payments').select('*, profiles(full_name,email)').order('created_at',{ascending:false}),supabase.from('profiles').select('id,full_name,email,role,seller_status,account_status,plan,subscription_status,subscription_expires_at,created_at').order('created_at',{ascending:false}),supabase.from('promotion_settings').select('*').eq('id',1).maybeSingle(),supabase.from('promotion_redemptions').select('id',{count:'exact',head:true}),supabase.from('listings').select('*, profiles!listings_seller_id_fkey(full_name,email,town,seller_status,account_status,plan,subscription_status,subscription_expires_at)').order('created_at',{ascending:false})]);setApplications(a.data||[]);setPayments(p.data||[]);setAdminUsers(u.data||[]);setAdminListings(l.data||[]);setPromotion(c.data||null);setPromoRedemptions(r.count||0);if(l.error)tell(`Could not load advertisements: ${l.error.message}`)}
 async function signIn(e){e.preventDefault();setBusy(true);const f=new FormData(e.currentTarget);const {error}=await supabase.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});setBusy(false);if(error)tell(error.message);else setAuthOpen(false)}
 async function signUp(e){e.preventDefault();setBusy(true);const f=new FormData(e.currentTarget);const {data,error}=await supabase.auth.signUp({email:f.get('email'),password:f.get('password'),options:{data:{full_name:f.get('name'),phone:f.get('phone'),town:f.get('town'),province:f.get('province')}}});setBusy(false);if(error)tell(error.message);else{setAuthOpen(false);tell(data.session?'Account created.':'Check your email to confirm registration.')}}
 async function logout(){await supabase.auth.signOut();setTab('market');tell('You have signed out.')}
 async function applySeller(e){e.preventDefault();setBusy(true);const f=new FormData(e.currentTarget);const {error}=await supabase.from('seller_applications').insert({user_id:session.user.id,business_name:f.get('business'),description:f.get('description'),category:f.get('category'),status:'pending'});setBusy(false);if(error)tell(error.message);else{setShowSeller(false);tell('Seller application submitted for owner approval.')}}
 async function addListing(form,photos,progress){
  if(!session?.user)throw new Error('Please sign in before publishing.');
  await publishWithPhotos({client:supabase,sellerId:session.user.id,form,photos,progress});
  setShowForm(false);tell('Advertisement published.');loadListings();if(profile?.role==='owner')loadAdmin()
 }
 async function sendEnquiry(e){e.preventDefault();if(!session?.user){setAuthMode('login');setAuthOpen(true);tell('Please sign in before sending an enquiry.');return}if(!selectedListing||selectedListing.seller_id===session.user.id){tell('You cannot enquire about your own advertisement.');return}setBusy(true);const f=new FormData(e.currentTarget);const {error}=await supabase.from('enquiries').insert({listing_id:selectedListing.id,buyer_id:session.user.id,message:String(f.get('message')||'').trim(),buyer_phone:String(f.get('buyer_phone')||'').trim()||null});setBusy(false);if(error)tell(`Could not send your enquiry: ${error.message}`);else{setSelectedListing(null);tell('Your enquiry has been sent to the seller. They can contact you using the phone number you provided.')}}
 async function submitPayment(e){e.preventDefault();setBusy(true);const f=new FormData(e.currentTarget);const {error}=await supabase.from('payments').insert({user_id:session.user.id,plan:f.get('plan'),amount:Number(f.get('amount')),method:f.get('method'),reference:f.get('reference'),proof_url:f.get('proof_url')||null,status:'pending'});setBusy(false);if(error)tell(error.message);else tell('Payment submitted. Membership activates after payment verification.')}
 async function decideSeller(id,status){const {error}=await supabase.rpc('owner_review_seller',{application_id:id,new_status:status,reason:null});if(error)tell(error.message);else{tell(`Application ${status}.`);loadAdmin();loadListings()}}
 async function decidePayment(id,status){const {error}=await supabase.rpc('owner_review_payment',{payment_id:id,new_status:status});if(error)tell(error.message);else{tell(`Payment ${status}.`);loadAdmin();loadProfile();loadListings()}}
 async function suspendUser(id,disabled){const {error}=await supabase.from('profiles').update({account_status:disabled?'suspended':'active'}).eq('id',id);if(error)tell(error.message);else{tell('Account updated.');loadAdmin();loadListings()}}
 async function setPromotionEnabled(enabled){const {error}=await supabase.rpc('owner_set_promotion_enabled',{enabled});if(error)tell(error.message);else{tell(enabled?'30-day promotional offer enabled.':'Promotional offer disabled.');loadAdmin()}}
 async function updateListingStatus(id,status){const {error}=await supabase.from('listings').update({status,updated_at:new Date().toISOString()}).eq('id',id);if(error)tell(error.message);else{tell(`Advertisement ${status}.`);loadAdmin();loadListings()}}
 const filtered=useMemo(()=>items.filter(x=>(category==='All categories'||x.category===category)&&(`${x.title} ${x.description} ${x.location} ${x.category}`).toLowerCase().includes(query.toLowerCase())),[items,category,query]);
 const isSeller=profile?.seller_status==='approved';
 if(!configured)return <Setup/>;
 return <div className="app"><header className="topbar"><button className="brand" onClick={()=>setTab('market')}><span className="brandmark">ZH</span><span><b>ZENITH HUB</b><small>MARKETPLACE</small></span></button><nav className={menuOpen?'nav open':'nav'}><button className={tab==='market'?'active':''} onClick={()=>{setTab('market');setMenuOpen(false)}}>Marketplace</button>{session&&<><button className={tab==='favourites'?'active':''} onClick={()=>{setTab('favourites');setMenuOpen(false)}}><Heart size={15}/> My favourites ({favouriteIds.length})</button><button className={tab==='notifications'?'active':''} onClick={()=>{setTab('notifications');setMenuOpen(false);loadNotifications()}}><Bell size={15}/> Notifications {notifications.filter(n=>!n.read_at).length>0&&<span className="nav-count">{notifications.filter(n=>!n.read_at).length}</span>}</button><button className={tab==='account'?'active':''} onClick={()=>{setTab('account');setMenuOpen(false)}}>My account</button>{profile?.role==='owner'&&<button className={tab==='admin'?'active':''} onClick={()=>{setTab('admin');setMenuOpen(false)}}>Owner dashboard</button>}</>}</nav><div className="head-actions">{session?<><span className="welcome">Hi, {profile?.full_name?.split(' ')[0]||'Member'}</span><button className="iconbtn" title="Sign out" onClick={logout}><LogOut size={18}/></button></>:<button className="btn btn-light" onClick={()=>setAuthOpen(true)}>Sign in / Join</button>}<button className="iconbtn mobile-menu" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}</button></div></header>
 <main>{tab==='market'&&<><section className="hero"><div><span className="eyebrow">ZIMBABWE'S ONLINE MARKETPLACE</span>{promoPublic&&<div className="promo-ribbon">30 DAYS FREE · JOIN OUR LAUNCH PROMOTION</div>}<h1>Buy. Sell. Discover.<br/><em>All in one place.</em></h1><p>Find products and services from people and businesses across Zimbabwe.</p><div className="hero-actions"><button className="btn btn-white" onClick={()=>session?setShowForm(true):setAuthOpen(true)}><Plus size={17}/> Advertise with us</button><span className="hero-note">Local sellers. More choices. Direct connections.</span></div></div><div className="hero-art"><div className="art-circle"><Store size={86}/></div><div className="float-card"><b>Made for Zimbabwe</b><small>Products & services near you</small></div></div></section><section className="searchbar"><div className="searchinput"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products, services or locations..."/></div><select value={category} onChange={e=>setCategory(e.target.value)}><option>All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></section><section className="section"><div className="section-head"><div><span className="eyebrow blue">EXPLORE</span><h2>Browse categories</h2></div></div><div className="category-grid">{categories.slice(0,8).map((c,i)=><button className={'category-card cat'+i} key={c} onClick={()=>setCategory(c)}><span>{['🚗','📱','🏠','🛋️','🧱','🌾','👕','🧰'][i]}</span><b>{c}</b></button>)}</div></section><section className="section"><div className="section-head"><div><span className="eyebrow blue">FRESH ON THE MARKET</span><h2>Latest advertisements</h2></div><span className="muted">{filtered.length} listings</span></div>{filtered.length?<div className="listing-grid">{filtered.map(item=><ListingCard key={item.id} item={item} viewerKey={session?.user?.id||"guest"} onView={()=>setSelectedListing(item)} isFavourite={favouriteIds.includes(item.id)} onToggleFavourite={()=>toggleFavourite(item.id)}/>)}</div>:<div className="empty"><Package size={34}/><h3>No advertisements found</h3><p>Try another search or check back soon.</p>{session&&<button className="btn btn-primary" onClick={()=>setShowForm(true)}>Post an advertisement</button>}</div>}</section></>}
 {tab==='favourites'&&session&&<section className="section"><div className="section-head"><div><span className="eyebrow blue">YOUR SAVED ITEMS</span><h2>My favourites</h2></div><span className="muted">{items.filter(item=>favouriteIds.includes(item.id)).length} saved advertisements</span></div>{items.filter(item=>favouriteIds.includes(item.id)).length?<div className="listing-grid">{items.filter(item=>favouriteIds.includes(item.id)).map(item=><ListingCard key={item.id} item={item} viewerKey={session?.user?.id||"guest"} onView={()=>setSelectedListing(item)} isFavourite={true} onToggleFavourite={()=>toggleFavourite(item.id)}/>)}</div>:<div className="empty"><Heart size={34}/><h3>No favourites saved yet</h3><p>Browse the Marketplace and tap the heart on an advertisement to save it here.</p><button className="btn btn-primary" onClick={()=>setTab('market')}>Explore Marketplace</button></div>}</section>}
 {tab==='notifications'&&session&&<section className="section notifications-page"><div className="section-head"><div><span className="eyebrow blue">YOUR UPDATES</span><h2>Notifications</h2><p className="muted">Important updates about your account and marketplace activity.</p></div><button className="btn btn-outline" onClick={markAllNotificationsRead} disabled={!notifications.some(n=>!n.read_at)}>Mark all as read</button></div>{notifications.length?notifications.map(n=><article className={`notification-card ${n.read_at?'is-read':'is-unread'}`} key={n.id}><div className="notification-icon"><Bell size={18}/></div><div className="notification-content"><div className="notification-title-row"><b>{n.title}</b>{!n.read_at&&<span className="unread-dot">New</span>}</div><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString()}</small></div>{!n.read_at&&<button className="btn btn-outline notification-read" onClick={()=>markNotificationRead(n.id)}><Check size={15}/> Mark read</button>}</article>):<div className="empty"><Bell size={34}/><h3>No notifications yet</h3><p>We'll show important marketplace updates here.</p></div>}</section>}
 {tab==='account'&&session&&<Account profile={profile} onSeller={()=>setShowSeller(true)} onPost={()=>setShowForm(true)} onPay={submitPayment} onRefreshProfile={loadProfile} session={session} tell={tell}/>}
 {tab==='admin'&&profile?.role==='owner'&&<Admin applications={applications} payments={payments} listings={adminListings} users={adminUsers} promotion={promotion} promoRedemptions={promoRedemptions} onPromotion={setPromotionEnabled} onSeller={decideSeller} onPayment={decidePayment} onSuspend={suspendUser} onListingStatus={updateListingStatus} reload={loadAdmin} onReviewsChanged={loadListings}/>}
 </main><footer><div className="footer-brand"><span className="brandmark">ZH</span><b>ZENITH HUB MARKETPLACE</b></div><p>Connecting buyers and sellers across Zimbabwe.</p><small>© {new Date().getFullYear()} Zenith Hub Marketplace. All rights reserved.</small></footer>
 {notice&&<div className="toast"><AlertCircle size={18}/>{notice}<button onClick={()=>setNotice('')}><X size={16}/></button></div>}
 {authOpen&&<Modal title={authMode==='login'?'Welcome back':'Create your account'} close={()=>setAuthOpen(false)}><div className="switcher"><button className={authMode==='login'?'selected':''} onClick={()=>setAuthMode('login')}>Sign in</button><button className={authMode==='signup'?'selected':''} onClick={()=>setAuthMode('signup')}>Register</button></div><form onSubmit={authMode==='login'?signIn:signUp} className="form">{authMode==='signup'&&<><Field label="Full name" name="name" required/><Field label="Phone number" name="phone" placeholder="+263..." required/><Field label="Town / City" name="town" required/><Field label="Province" name="province" required/></>}<Field label="Email address" name="email" type="email" required/><Field label="Password" name="password" type="password" required/><button className="btn btn-primary full" disabled={busy}>{busy?'Please wait...':authMode==='login'?'Sign in':'Create account'}</button></form><p className="fineprint">By continuing, you agree to our terms and privacy policy.</p></Modal>}
 {selectedListing&&<Modal title="Advertisement details" close={()=>setSelectedListing(null)}><div className="listing-detail"><ListingGallery key={selectedListing.id} item={selectedListing} viewerKey={session?.user?.id||"guest"}/><span className="listing-cat">{selectedListing.category} · {selectedListing.kind}</span><h2>{selectedListing.title}</h2><div className="price">{selectedListing.price_type==='negotiable'?'Negotiable':selectedListing.price_type==='contact'?'Contact for price':money(selectedListing.price)}</div><p className="detail-description">{selectedListing.description}</p><button className={`btn ${favouriteIds.includes(selectedListing.id)?'btn-light':'btn-outline'} full favourite-detail`} onClick={()=>toggleFavourite(selectedListing.id)}><Heart size={17} fill={favouriteIds.includes(selectedListing.id)?'currentColor':'none'}/>{favouriteIds.includes(selectedListing.id)?'Remove from favourites':'Save to favourites'}</button><p className="listing-location"><MapPin size={15}/>{selectedListing.location}</p>{selectedListing.condition&&<p><b>Condition:</b> {selectedListing.condition}</p>}<p><b>Seller:</b> {selectedListing.profiles?.full_name||'Marketplace seller'}</p><a className="btn btn-primary full" href={`https://wa.me/${(selectedListing.contact_phone||'').replace(/\D/g,'').replace(/^0/,'263')}`} target="_blank" rel="noreferrer"><MessageCircle size={17}/> Contact seller on WhatsApp</a>{session?.user&&selectedListing.seller_id!==session.user.id?<div className="enquiry-box"><h3>Send an enquiry</h3><p className="muted">Ask the seller a question about this advertisement. Include your phone number if you would like them to call or WhatsApp you.</p><form className="form" onSubmit={sendEnquiry}><label>Your message<textarea name="message" rows="3" minLength="3" maxLength="2000" placeholder="I am interested. Is this still available?" required/></label><Field label="Your phone / WhatsApp number (optional)" name="buyer_phone" placeholder="+263..." defaultValue={profile?.phone||''}/><button className="btn btn-outline full" disabled={busy}>{busy?'Sending...':'Send enquiry to seller'}</button></form></div>:!session?.user?<p className="fineprint">Sign in to send the seller an enquiry.</p>:null}{session?.user&&selectedListing.seller_id!==session.user.id&&<ReportAdvertisement key={selectedListing.id+session.user.id} listing={selectedListing} tell={tell}/>}
<SellerReviewPanel key={selectedListing.seller_id+":"+(session?.user?.id||"guest")} sellerId={selectedListing.seller_id} viewerId={session?.user?.id} tell={tell} onChanged={loadListings} onSignIn={()=>{setSelectedListing(null);setAuthMode("login");setAuthOpen(true)}}/><p className="fineprint">You will contact the seller directly. Zenith Hub does not handle payment or delivery for this transaction.</p></div></Modal>}
 {showSeller&&<Modal title="Apply to become a seller" close={()=>setShowSeller(false)}><p className="muted">Your application will be reviewed by the Zenith Hub owner. Approval is required before you can publish advertisements.</p><form className="form" onSubmit={applySeller}><Field label="Business / trading name" name="business" required/><label>Business category<select name="category" required>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Tell us about your business<textarea name="description" rows="4" required/></label><button className="btn btn-primary full" disabled={busy}>{busy?'Submitting...':'Submit seller application'}</button></form></Modal>}
 {showForm&&<ListingCreateModal close={()=>setShowForm(false)} onPublish={addListing}/>}
 </div>
}
function Setup(){return <div className="setup"><div className="setup-card"><span className="brandmark">ZH</span><h1>Zenith Hub Marketplace</h1><h2>Connect your Supabase project</h2><p>The application code is ready. Add your Supabase project URL and public anon key to a <code>.env</code> file to connect authentication and the database.</p><ol><li>Create a Supabase project.</li><li>Run <code>supabase/migrations/001_initial_schema.sql</code> in the SQL editor.</li><li>Copy <code>.env.example</code> to <code>.env</code> and add your project credentials.</li><li>Start the app with <code>npm install</code> and <code>npm run dev</code>.</li></ol><p className="warning">Do not put your Supabase service-role key in this frontend application.</p></div></div>}
const LISTING_PHOTO_BUCKET='zh-listing-photos';
const MAX_LISTING_PHOTOS=5;
const MAX_INPUT_PHOTO_BYTES=15*1024*1024;
const MAX_STORED_PHOTO_BYTES=5*1024*1024;
const MAX_PHOTO_EDGE=1600;
const PHOTO_TYPES=['image/jpeg','image/png','image/webp'];
function photoUuid(){
 if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
 const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
function photoPaths(item){return Array.isArray(item?.photo_paths)?item.photo_paths.filter(p=>typeof p==='string'&&p.length>0).slice(0,MAX_LISTING_PHOTOS):[]}
function photoInputError(file){
 if(!file||!file.size)return 'This photo appears to be empty.';
 if(!PHOTO_TYPES.includes(file.type)&&!(file.type===''&&/\.(jpe?g|png|webp)$/i.test(file.name)))return 'Choose a JPG, PNG or WebP image. Convert HEIC images to JPEG first.';
 if(file.size>MAX_INPUT_PHOTO_BYTES)return 'This photo is larger than 15 MB. Choose a smaller image.';
 return '';
}
function photoDimensions(width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||width*height>60000000)throw new Error('This image has unsupported dimensions. Choose a smaller photo.');
 const scale=Math.min(1,MAX_PHOTO_EDGE/Math.max(width,height));
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
async function prepareListingPhoto(file){
 const invalid=photoInputError(file);
 if(invalid)throw new Error(invalid);
 const original=URL.createObjectURL(file);let img;
 try{
  img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('This file could not be opened as an image.'));img.src=original});
  const dimensions=photoDimensions(img.naturalWidth,img.naturalHeight);
  const canvas=document.createElement('canvas');canvas.width=dimensions.width;canvas.height=dimensions.height;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Your browser could not prepare the photo.');
  // JPEG has no alpha channel: use a white background for transparent images.
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.84));
  if(!blob||blob.type!=='image/jpeg'||blob.size>MAX_STORED_PHOTO_BYTES)throw new Error('Could not resize this photo. Try a smaller JPEG.');
  return blob;
 }finally{URL.revokeObjectURL(original)}
}
async function publishWithPhotos({client,sellerId,form,photos,progress,newId=photoUuid}){
 if(!sellerId)throw new Error('Please sign in before publishing.');
 if(photos.length>MAX_LISTING_PHOTOS)throw new Error('Choose no more than five photos.');
 const listingId=newId(),attempted=[];
 const bucket=client.storage.from(LISTING_PHOTO_BUCKET);
 const paths=photos.map(()=>sellerId+'/'+listingId+'/'+newId()+'.jpg');
 const payload={id:listingId,seller_id:sellerId,title:form.get('title'),kind:form.get('kind'),category:form.get('category'),description:form.get('description'),price_type:form.get('price_type'),price:form.get('price')?Number(form.get('price')):null,location:form.get('location'),condition:form.get('condition')||null,contact_phone:form.get('contact_phone'),image_url:null,photo_paths:paths,status:'published'};
 try{
  for(let i=0;i<photos.length;i++){
   const blob=photos[i].blob;
   if(!blob||blob.type!=='image/jpeg'||!blob.size||blob.size>MAX_STORED_PHOTO_BYTES)throw new Error('Invalid prepared photo.');
   progress('Uploading photo '+(i+1)+' of '+photos.length+'…');
   attempted.push(paths[i]);
   const {error}=await bucket.upload(paths[i],blob,{contentType:'image/jpeg',cacheControl:'60',upsert:false});
   if(error)throw new Error('Photo '+(i+1)+': '+error.message);
  }
  progress('Publishing advertisement…');
  const {error}=await client.from('listings').insert(payload);
  if(error)throw new Error(error.message);
  return listingId;
 }catch(error){
  // The database delete policy protects all paths referenced by existing
  // listings, including when the publish succeeded but the response was lost.
  let cleanupFailed=false;
  if(attempted.length){
   try{const cleanup=await bucket.remove(attempted);cleanupFailed=!!cleanup.error}catch(_e){cleanupFailed=true}
  }
  const message=error?.message||'The advertisement could not be published.';
  throw new Error(message+' Check My account → My advertisements before retrying.'+(cleanupFailed?' Some uploaded files could not be cleaned up automatically; contact the owner if needed.':''));
 }
}
function StoredListingPhoto({path,legacyUrl,alt,lazy=false,viewerKey='',className=''}){
 const container=useRef(null);
 const [state,setState]=useState({path:null,src:null,failed:false});
 const [legacyFailed,setLegacyFailed]=useState(false);
 const [retry,setRetry]=useState(0);
 useEffect(()=>setLegacyFailed(false),[legacyUrl]);
 useEffect(()=>{
  if(!path)return;
  let cancelled=false,objectUrl=null,observer=null,started=false;
  setState({path,src:null,failed:false});
  async function download(){
   if(started||cancelled)return;started=true;
   try{
    const {data,error}=await supabase.storage.from(LISTING_PHOTO_BUCKET).download(path,{}, {cache:'no-store'});
    if(error||!data)throw error||new Error('Photo unavailable.');
    if(!cancelled){objectUrl=URL.createObjectURL(data);setState({path,src:objectUrl,failed:false})}
   }catch(_e){if(!cancelled)setState({path,src:null,failed:true})}
  }
  if(lazy&&container.current&&'IntersectionObserver' in window){
   observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();download()}},{rootMargin:'180px'});
   observer.observe(container.current);
  }else download();
  return()=>{cancelled=true;if(observer)observer.disconnect();if(objectUrl)URL.revokeObjectURL(objectUrl)};
 },[path,lazy,viewerKey,retry]);
 const current=state.path===path?state:{src:null,failed:false};
 const src=path?current.src:!legacyFailed?legacyUrl:null;
 const failed=path?current.failed:legacyFailed;
 return <div ref={container} className={'stored-photo '+className}>
  {src?<img src={src} alt={alt} loading={lazy?'lazy':'eager'} decoding="async" referrerPolicy="no-referrer" onError={()=>path?setState({path,src:null,failed:true}):setLegacyFailed(true)}/>:<div className="photo-placeholder">
   {path&&!failed?<span className="photo-loading">Loading photo…</span>:<><Package size={30}/>{failed&&<span>Photo unavailable</span>}{failed&&!lazy&&path&&<button type="button" className="btn btn-outline" onClick={()=>setRetry(r=>r+1)}>Retry</button>}</>}
  </div>}
 </div>
}
function ListingGallery({item,viewerKey}){
 const paths=photoPaths(item);
 const [index,setIndex]=useState(0);
 const current=Math.min(index,Math.max(0,paths.length-1));
 if(!paths.length&&!item.image_url)return null;
 const shift=step=>setIndex((current+step+paths.length)%paths.length);
 return <div className="listing-gallery">
  <div className="gallery-photo">
   <StoredListingPhoto key={paths[current]||item.image_url} path={paths[current]} legacyUrl={paths.length?null:item.image_url} alt={item.title+' – photo '+(current+1)} viewerKey={viewerKey}/>
   {paths.length>1&&<><button type="button" className="gallery-arrow gallery-prev" aria-label="Previous photo" onClick={()=>shift(-1)}><ChevronLeft size={21}/></button><button type="button" className="gallery-arrow gallery-next" aria-label="Next photo" onClick={()=>shift(1)}><ChevronRight size={21}/></button><span className="gallery-counter">{current+1} / {paths.length}</span></>}
  </div>
  {paths.length>1&&<div className="gallery-pages" aria-label="Choose photo">{paths.map((p,i)=><button key={p} type="button" className={current===i?'gallery-page selected':'gallery-page'} aria-label={'View photo '+(i+1)} aria-pressed={current===i} onClick={()=>setIndex(i)}>{i+1}</button>)}</div>}
 </div>
}
function ListingCreateModal({close,onPublish}){
 const [photos,setPhotos]=useState([]),[preparing,setPreparing]=useState(false),[busy,setBusy]=useState(false),[progress,setProgress]=useState(''),[error,setError]=useState(''),[photoError,setPhotoError]=useState('');
 const localUrls=useRef(new Set()),mounted=useRef(true),running=useRef(false),picking=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;localUrls.current.forEach(u=>URL.revokeObjectURL(u));localUrls.current.clear()}},[]);
 function safeClose(){if(!running.current&&!picking.current)close()}
 async function selectPhotos(e){
  const files=Array.from(e.target.files||[]);e.target.value='';
  if(!files.length||picking.current||running.current)return;
  picking.current=true;setPreparing(true);setPhotoError('');
  const next=[...photos],messages=[];
  try{
   for(const file of files){
    if(next.length>=MAX_LISTING_PHOTOS){messages.push('Maximum five photos. Remove one to add another.');break}
    const fingerprint=file.name+'|'+file.size+'|'+file.lastModified;
    if(next.some(p=>p.fingerprint===fingerprint)){messages.push(file.name+': already selected.');continue}
    try{
     const blob=await prepareListingPhoto(file);
     if(!mounted.current)break;
     const preview=URL.createObjectURL(blob);localUrls.current.add(preview);
     next.push({id:photoUuid(),fingerprint,name:file.name,blob,preview});
    }catch(e){messages.push(file.name+': '+(e.message||'Unable to open photo.'))}
   }
   if(mounted.current){setPhotos(next);setPhotoError(messages.join(' '))}
  }finally{picking.current=false;if(mounted.current)setPreparing(false)}
 }
 function removePhoto(id){const p=photos.find(x=>x.id===id);if(!p||preparing||busy)return;URL.revokeObjectURL(p.preview);localUrls.current.delete(p.preview);setPhotos(prev=>prev.filter(x=>x.id!==id));setPhotoError('')}
 function coverPhoto(id){if(preparing||busy)return;setPhotos(prev=>{const p=prev.find(x=>x.id===id);return p?[p,...prev.filter(x=>x.id!==id)]:prev})}
 async function submit(e){
  e.preventDefault();if(running.current||picking.current)return;
  const form=new FormData(e.currentTarget);
  running.current=true;setBusy(true);setError('');setProgress('Preparing advertisement…');
  try{await onPublish(form,photos,message=>{if(mounted.current)setProgress(message)})}
  catch(e){if(mounted.current)setError(e.message||'Unable to publish. Please try again.')}
  finally{running.current=false;if(mounted.current){setBusy(false);setProgress('')}}
 }
 return <Modal title="Create an advertisement" close={safeClose}><form className="form listing-create-form" onSubmit={submit}>
 <fieldset className="listing-create-fields" disabled={busy||preparing}>
 <div className="photo-picker">
  <div className="photo-picker-heading"><strong>Advertisement photos</strong><span>{photos.length} / {MAX_LISTING_PHOTOS}</span></div>
  <p className="muted">Add up to five photos from your phone or computer. The first photo is the cover. JPG, PNG and WebP accepted; up to 15 MB each.</p>
  <label className={'photo-upload-zone '+(photos.length>=MAX_LISTING_PHOTOS?'photo-upload-disabled':'')}><UploadCloud size={27}/><b>{preparing?'Preparing photos…':'Choose photos'}</b><small>Photos are resized before upload.</small><input aria-label="Choose advertisement photos" type="file" multiple accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={selectPhotos} disabled={preparing||busy||photos.length>=MAX_LISTING_PHOTOS}/></label>
  {photoError&&<p className="report-error" role="alert">{photoError}</p>}
  {photos.length>0&&<div className="photo-previews">{photos.map((p,i)=><div className="photo-preview" key={p.id}>
   <img src={p.preview} alt={'Preview '+(i+1)} />
   <button type="button" className="photo-remove" aria-label={'Remove photo '+(i+1)} onClick={()=>removePhoto(p.id)}><X size={16}/></button>
   {i===0?<span className="photo-cover-label">Cover</span>:<button type="button" className="photo-set-cover" onClick={()=>coverPhoto(p.id)}>Make cover</button>}
  </div>)}</div>}
 </div>
 <Field label="Title" name="title" required/>
 <label>Advertisement type<select name="kind"><option value="product">Product</option><option value="service">Service</option></select></label>
 <label>Category<select name="category">{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Description<textarea name="description" rows="4" required/></label>
 <div className="two"><label>Price type<select name="price_type"><option value="fixed">Fixed price</option><option value="negotiable">Negotiable</option><option value="contact">Contact for price</option></select></label><Field label="Price (USD)" name="price" type="number" min="0" step="0.01"/></div>
 <Field label="Location (town / city)" name="location" required/>
 <label>Condition (products)<select name="condition"><option value="">Not applicable</option><option>New</option><option>Used</option></select></label>
 <Field label="Contact phone" name="contact_phone" placeholder="+263..." required/>
 </fieldset>
 {error&&<p className="report-error" role="alert">{error}</p>}
 {progress&&<p className="photo-progress" role="status">{progress}</p>}
 <button className="btn btn-primary full" disabled={busy||preparing}>{busy?'Publishing…':preparing?'Preparing photos…':'Publish advertisement'}</button>
 </form></Modal>
}
function ListingCard({item,onView,isFavourite=false,onToggleFavourite,viewerKey}){return <article className="listing-card"><div className="listing-photo"><StoredListingPhoto path={photoPaths(item)[0]} legacyUrl={photoPaths(item).length?null:item.image_url} alt={item.title} lazy viewerKey={viewerKey}/>{photoPaths(item).length>1&&<span className="listing-photo-count">{photoPaths(item).length} photos</span>}<span className="kind-tag">{item.kind}</span><button type="button" className={`favourite-button ${isFavourite?'saved':''}`} title={isFavourite?'Remove from favourites':'Save to favourites'} aria-label={isFavourite?'Remove from favourites':'Save to favourites'} onClick={onToggleFavourite}><Heart size={18} fill={isFavourite?'currentColor':'none'}/></button></div><div className="listing-info"><span className="listing-cat">{item.category}</span><h3>{item.title}</h3><div className="price">{item.price_type==='negotiable'?'Negotiable':item.price_type==='contact'?'Contact for price':money(item.price)}</div><div className="listing-location"><MapPin size={14}/>{item.location}</div><p>{item.description}</p><div className="seller-line"><span>{item.profiles?.full_name||'Marketplace seller'}</span><span>Seller</span></div><SellerRatingBadge summary={item.seller_rating}/><button className="btn btn-outline full view-details" onClick={onView}>View advertisement details</button></div></article>}
const DAY_MS=24*60*60*1000;
function membershipInfo(p,now=Date.now()){
 const expiry=p?.subscription_expires_at?Date.parse(p.subscription_expires_at):NaN;
 const remaining=Number.isFinite(expiry)?expiry-now:NaN;
 const current=p?.account_status==='active'&&p?.subscription_status==='active'&&remaining>0;
 let state='inactive';
 if(p&&p.account_status&&p.account_status!=='active')state='restricted';
 else if(current)state=remaining<=7*DAY_MS?'expiring':'active';
 else if(p?.subscription_status==='expired'||(Number.isFinite(remaining)&&remaining<=0))state='expired';
 return {state,current,expiry,days:current?Math.ceil(remaining/DAY_MS):0,remaining:current?remaining:0};
}
function sellerEligible(p,now=Date.now()){
 return !!p&&p.seller_status==='approved'&&p.plan==='seller'&&membershipInfo(p,now).current;
}
function expiryLabel(value){
 if(!value||!Number.isFinite(Date.parse(value)))return 'No expiry date';
 return new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Africa/Harare',hourCycle:'h23'}).format(new Date(value))+' CAT';
}
const MEMBERSHIP_LABELS={active:'Active',expiring:'Expiring soon',expired:'Expired',inactive:'Not active',restricted:'Account restricted'};
function MembershipState({state}){
 return <span className={'membership-badge membership-'+state}>{MEMBERSHIP_LABELS[state]||state}</span>
}
function MembershipSummary({profile,now,onRenew,onRefresh,refreshing,pendingPayments=0,pausedAds=0}){
 const info=membershipInfo(profile,now);
 return <div className="membership-summary">
  <div className="membership-summary-top"><div><span className="muted">{profile.plan==='seller'?'Seller plan · $5 / 30 days':'Buyer plan · $1 / 30 days'}</span><div className="membership-countdown">{info.current?(info.remaining<DAY_MS?'Less than 1 day':info.days+' days'):'—'}</div><small className="muted">{info.current?'Remaining in current membership':'No active membership countdown'}</small></div><MembershipState state={info.state}/></div>
  <div className="membership-expiry"><span>Expiry</span><b>{expiryLabel(profile.subscription_expires_at)}</b></div>
  {info.state==='expiring'&&<p className="membership-warning"><Clock size={16}/> Renew before expiry to keep your membership active.</p>}
  {info.state==='expired'&&<p className="membership-warning"><AlertCircle size={16}/> Your membership has expired. Submit a renewal payment for verification.</p>}
  {info.state==='restricted'&&<p className="membership-warning"><AlertCircle size={16}/> Your account is restricted. Contact the owner for assistance.</p>}
  {pausedAds>0&&<p className="membership-warning"><Package size={16}/> {pausedAds} published advertisement{pausedAds===1?' is':'s are'} paused until you have an approved, active seller membership. Manually hidden, sold or removed ads stay unchanged.</p>}
  {pendingPayments>0&&<p className="muted membership-pending">{pendingPayments} payment{pendingPayments===1?' is':'s are'} awaiting owner verification.</p>}
  <div className="membership-actions"><button type="button" className="btn btn-primary" onClick={onRenew}>{info.current?'Renew membership':'Activate / renew membership'}</button><button type="button" className="btn btn-outline" onClick={onRefresh} disabled={refreshing}>{refreshing?'Refreshing…':'Refresh'}</button></div>
  <small className="muted">Payment verification adds 30 days. Renewal is not an automatic debit.</small>
 </div>
}
function OwnerSubscriptions({onChecked}){
 const PAGE_SIZE=50;
 const [filter,setFilter]=useState('all'),[offset,setOffset]=useState(0),[version,setVersion]=useState(0);
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[running,setRunning]=useState(false),[error,setError]=useState(''),[result,setResult]=useState('');
 useEffect(()=>{
  let cancelled=false;setLoading(true);setError('');
  supabase.rpc('owner_subscription_overview',{p_filter:filter,p_offset:offset,p_limit:PAGE_SIZE}).then(({data:response,error})=>{
   if(cancelled)return;if(error){setError(error.message);setData(null)}else if(!response||!Array.isArray(response.rows)){setError('Invalid subscription response.');setData(null)}else setData(response);
  }).catch(e=>{if(!cancelled){setError(e.message||'Could not load subscriptions.');setData(null)}}).finally(()=>{if(!cancelled)setLoading(false)});
  return()=>{cancelled=true};
 },[filter,offset,version]);
 async function run(){
  if(running)return;setRunning(true);setError('');setResult('');
  try{
   const {data,error}=await supabase.rpc('owner_run_subscription_checks');
   if(error)throw error;
   setResult(data?.skipped?'A subscription check is already running. Refresh shortly.':
    'Check complete: '+(data?.expired_members??0)+' memberships expired, '+(data?.expired_periods??0)+' old subscription periods closed, '+(data?.reminders_created??0)+' reminders created.');
   setOffset(0);setVersion(v=>v+1);onChecked?.();
  }catch(e){setError(e.message||'Subscription check failed.')}finally{setRunning(false)}
 }
 const stats=data?.summary||{},total=Number(data?.total||0),rows=data?.rows||[];
 const cards=[['Current memberships',stats.active,'Includes expiring memberships'],['Expiring in 7 days',stats.expiring,'Current memberships'],['Expired memberships',stats.expired,'Renewal required'],['Paused advertisements',stats.paused_advertisements,'Published but seller ineligible']];
 return <div className="subscription-owner">
  <div className="section-head subscription-owner-head"><div><h3>Subscription management</h3><p className="muted">Monitor membership deadlines and renewals. The owner account is excluded from member totals.</p></div><div className="membership-actions"><button className="btn btn-outline" disabled={loading||running} onClick={()=>setVersion(v=>v+1)}>Refresh</button><button className="btn btn-primary" disabled={running||loading} onClick={run}>{running?'Running check…':'Run subscription check'}</button></div></div>
  {result&&<p className="subscription-result" role="status">{result}</p>}{error&&<p className="report-error" role="alert">{error}</p>}
  {data&&<><div className="analytics-kpis">{cards.map(([label,value,note])=><article className="analytics-kpi" key={label}><div className="analytics-kpi-top">{label}</div><strong>{analyticsDisplay(value,'count')}</strong><small>{note}</small></article>)}</div>
  <div className="panel subscription-summary-strip"><span>Registered <b>{analyticsDisplay(stats.registered,'count')}</b></span><span>Inactive <b>{analyticsDisplay(stats.inactive,'count')}</b></span><span>Restricted <b>{analyticsDisplay(stats.restricted,'count')}</b></span></div></>}
  <div className="panel"><div className="section-head subscription-owner-head"><div><h3>Member subscriptions</h3><p className="muted">{data?total+' matching members · As of '+expiryLabel(data.as_of):'Loading member records…'}</p></div><label className="subscription-filter">Show <select value={filter} onChange={e=>{setFilter(e.target.value);setOffset(0)}}><option value="all">All members</option><option value="active">Current memberships</option><option value="expiring">Expiring in 7 days</option><option value="expired">Expired</option><option value="inactive">Not active</option><option value="restricted">Restricted accounts</option></select></label></div>
  {loading?<p className="muted" role="status">Loading subscriptions…</p>:rows.length?<><div className="analytics-table-scroll"><table className="analytics-table subscription-table"><thead><tr><th>Member</th><th>Plan</th><th>Membership</th><th>Expiry (CAT)</th><th>Pending payments</th><th>Paused ads</th></tr></thead><tbody>
  {rows.map(r=><tr key={r.id}><th scope="row"><span className="subscription-member">{r.full_name||'Member'}</span><small className="muted">{r.email||''}</small></th><td>{r.plan==='seller'?'Seller · $5':'Buyer · $1'}</td><td><MembershipState state={r.effective_status}/></td><td>{expiryLabel(r.subscription_expires_at)}</td><td>{r.pending_payments}</td><td>{r.paused_advertisements}</td></tr>)}
  </tbody></table></div><div className="subscription-pagination"><span className="muted">{offset+1}–{Math.min(offset+rows.length,total)} of {total}</span><button className="btn btn-outline" disabled={offset===0} onClick={()=>setOffset(Math.max(0,offset-PAGE_SIZE))}>Previous</button><button className="btn btn-outline" disabled={offset+rows.length>=total} onClick={()=>setOffset(offset+PAGE_SIZE)}>Next</button></div></>:!error?<p className="muted">No members match this filter.</p>:null}
  </div><div className="analytics-method"><h4>Automatic checks</h4><p>Published ads are paused at their seller's expiry time, even before a scheduled check runs. A verified eligible seller renewal restores previously published ads only. Scheduled reminders and updates run through Supabase Cron every 15 minutes once the schedule is installed. Confirm renewal payments in the Payments tab; no automatic charges are made.</p></div>
 </div>
}
function Account({profile,onSeller,onPost,onPay,onRefreshProfile,session,tell}){const [mine,setMine]=useState([]),[myPayments,setMyPayments]=useState([]),[myEnquiries,setMyEnquiries]=useState([]),[application,setApplication]=useState(null),[payPlan,setPayPlan]=useState('buyer'),[promoEnabled,setPromoEnabled]=useState(false),[promoUsed,setPromoUsed]=useState(false),[promoBusy,setPromoBusy]=useState(false);const [clock,setClock]=useState(()=>Date.now()),[refreshing,setRefreshing]=useState(false);const paymentFormRef=useRef(null);
useEffect(()=>{setClock(Date.now());const t=setInterval(()=>setClock(Date.now()),30000);return()=>clearInterval(t)},[]);
useEffect(()=>{setPayPlan(profile?.plan==='seller'?'seller':'buyer')},[profile?.plan,session?.user?.id]);
async function refreshMembership(){setRefreshing(true);try{await onRefreshProfile();const {data,error}=await supabase.from('payments').select('*').eq('user_id',session.user.id).order('created_at',{ascending:false});if(error)throw error;setMyPayments(data||[]);setClock(Date.now())}catch(e){tell(e.message||'Could not refresh membership.')}finally{setRefreshing(false)}}
function goToRenewal(){setPayPlan(profile?.plan==='seller'?'seller':'buyer');paymentFormRef.current?.scrollIntoView({behavior:'smooth',block:'center'})}
useEffect(()=>{if(!supabase||!session)return;supabase.from('listings').select('*').eq('seller_id',session.user.id).order('created_at',{ascending:false}).then(async({data})=>{const owned=data||[];setMine(owned);if(!owned.length){setMyEnquiries([]);return}const {data:enquiryRows,error}=await supabase.from('enquiries').select('*, listings!enquiries_listing_id_fkey(title)').in('listing_id',owned.map(x=>x.id)).order('created_at',{ascending:false});if(error){tell(`Could not load seller enquiries: ${error.message}`);return}setMyEnquiries(enquiryRows||[])});supabase.from('payments').select('*').eq('user_id',session.user.id).order('created_at',{ascending:false}).then(({data})=>setMyPayments(data||[]));supabase.from('seller_applications').select('*').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(1).maybeSingle().then(({data})=>setApplication(data));supabase.from('promotion_settings').select('enabled').eq('id',1).maybeSingle().then(({data})=>setPromoEnabled(!!data?.enabled));supabase.from('promotion_redemptions').select('id').eq('user_id',session.user.id).maybeSingle().then(({data})=>setPromoUsed(!!data))},[session]);async function claimPromo(){setPromoBusy(true);const {error}=await supabase.rpc('claim_promotional_access',{p_plan:payPlan});setPromoBusy(false);if(error)tell(error.message);else{tell('Your 30-day promotional membership is active.');const {data}=await supabase.from('profiles').select('*').eq('id',session.user.id).single();if(data)Object.assign(profile,data);setPromoUsed(true);window.location.reload()}}if(!profile)return <div className="empty">Loading your account...</div>;return <section className="section account-page"><span className="eyebrow blue">MEMBER AREA</span><h2>My account</h2><div className="account-summary"><div className="avatar"><UserRound/></div><div><h3>{profile.full_name}</h3><p>{profile.email}</p><span className="muted">{profile.town||'Zimbabwe'} · {profile.role==='owner'?'Owner':profile.seller_status==='approved'?'Approved seller':'Buyer account'}</span></div></div><div className="account-grid"><div className="panel"><h3>Membership</h3><MembershipSummary profile={profile} now={clock} onRenew={goToRenewal} onRefresh={refreshMembership} refreshing={refreshing} pendingPayments={myPayments.filter(p=>p.status==='pending').length} pausedAds={sellerEligible(profile,clock)?0:mine.filter(l=>l.status==='published').length}/>{promoEnabled&&!promoUsed&&!membershipInfo(profile,clock).current&&<div className="promo-card"><b>🎉 30 days free on Zenith Hub!</b><p>Try the marketplace free for one month as part of our promotional launch offer. One redemption per account.</p><button type="button" className="btn btn-primary full" disabled={promoBusy||(payPlan==='seller'&&profile.seller_status!=='approved')} onClick={claimPromo}>{promoBusy?'Activating...':`Activate free ${payPlan} membership`}</button>{payPlan==='seller'&&profile.seller_status!=='approved'&&<small>Seller membership is available after your seller application is approved.</small>}</div>}{promoUsed&&<p className="success-text"><CheckCircle size={16}/> Promotional period already used on this account.</p>}<div ref={paymentFormRef}><CustomerPaynowCheckout key={session.user.id} profile={profile} plan={payPlan} onPlan={setPayPlan} onConfirmed={refreshMembership}/></div><h4>Manual payment (alternative)</h4><form className="form" onSubmit={e=>{if(membershipInfo(profile,clock).current&&payPlan!==profile.plan&&!window.confirm('Changing plans takes effect on confirmation and carries forward your remaining membership time. Continue?')){e.preventDefault();return}onPay(e)}}><label>Membership plan<select name="plan" value={payPlan} onChange={e=>setPayPlan(e.target.value)}><option value="buyer">Buyer – $1/month</option><option value="seller">Seller – $5/month</option></select></label><label>Amount (USD)<input name="amount" type="number" value={payPlan==='buyer'?1:5} readOnly required/></label><label>Payment method<select name="method"><option value="ecocash">EcoCash</option><option value="bank_transfer">Bank transfer</option></select></label><Field label="Payment reference" name="reference" required/><Field label="Proof URL (optional)" name="proof_url"/><p className="muted membership-payment-note">Submit your payment reference for owner verification. No funds are debited by this form. Confirmed payments extend the membership by 30 days.</p>{payPlan!==profile.plan&&membershipInfo(profile,clock).current&&<p className="membership-warning">A plan change takes effect immediately when confirmed and carries forward existing unused time.</p>}<button className="btn btn-primary full">Submit payment</button></form></div><div className="panel"><h3>Seller centre</h3>{profile.seller_status==='approved'?<><p className="success-text"><CheckCircle size={17}/> Your seller account is approved.</p><button className="btn btn-primary full" onClick={onPost} disabled={!sellerEligible(profile,clock)}><Plus size={16}/> Create advertisement</button>{!sellerEligible(profile,clock)&&<p className="muted">Activate or renew an eligible seller membership to publish advertisements.</p>}</>:application?.status==='pending'?<p className="pending-text"><Clock size={17}/> Your seller application is awaiting owner review.</p>:profile.seller_status==='rejected'?<p>Your seller application was rejected. Contact support for details or reapply.</p>:<><p>Apply to advertise your products and services on Zenith Hub Marketplace. All sellers are reviewed by the platform owner.</p><button className="btn btn-primary full" onClick={onSeller}>Apply to become a seller</button></>}<h4>My advertisements ({mine.length})</h4>{mine.map(x=><div className="mini-row" key={x.id}><span>{x.title}</span><span className="muted">{x.status==='published'&&!sellerEligible(profile,clock)?'Paused (seller eligibility)':x.status}</span></div>)}<h4>Buyer enquiries ({myEnquiries.length})</h4>{myEnquiries.length?myEnquiries.map(enq=><div className="enquiry-row" key={enq.id}><b>{enq.listings?.title||'Your advertisement'}</b><p>{enq.message}</p><small>{new Date(enq.created_at).toLocaleString()} · Buyer phone: {enq.buyer_phone||'Not provided'}</small>{enq.buyer_phone&&<a className="btn btn-outline" target="_blank" rel="noreferrer" href={`https://wa.me/${enq.buyer_phone.replace(/\D/g,'').replace(/^0/,'263')}`}><MessageCircle size={15}/> Reply on WhatsApp</a>}</div>):<p className="muted">No buyer enquiries yet. Enquiries about your advertisements will appear here.</p>}</div></div>{profile.seller_status==="approved"&&<div className="panel"><SellerReviewPanel key={session.user.id} sellerId={session.user.id} viewerId={session.user.id} tell={tell} selfView/></div>}{profile.role==="member"&&profile.account_status==="active"&&<MySubmittedSellerReviews key={"my-reviews:"+session.user.id} tell={tell}/>}<MyReports key={session.user.id} userId={session.user.id}/><div className="panel payment-history"><h3>Payment history</h3>{myPayments.length?myPayments.map(p=><div className="mini-row" key={p.id}><span>{p.plan} · {money(p.amount)} · {p.method}</span><Status value={p.status}/></div>):<p className="muted">No payment records yet.</p>}</div></section>}
function Admin({applications,payments,listings,users,promotion,promoRedemptions,onPromotion,onSeller,onPayment,onSuspend,onListingStatus,reload,onReviewsChanged}){const [section,setSection]=useState('overview'),[photoListing,setPhotoListing]=useState(null);const pending=applications.filter(x=>x.status==='pending').length;const pendingPay=payments.filter(x=>x.status==='pending').length;return <section className="section admin-page"><span className="eyebrow blue">RESTRICTED ACCESS · OWNER ONLY</span><h2>Owner control centre</h2><div className="admin-tabs">{[['overview','Overview'],['analytics','Analytics'],['subscriptions','Subscriptions'],['listings','Advertisements'],['reports','Reports'],['seller-reviews','Seller reviews'],['sellers','Seller approvals'],['payments','Payments'],['paynow-test','Paynow test'],['paynow-live','Paynow checkout'],['users','Members'],['promotion','Promotions']].map(([v,l])=><button className={section===v?'selected':''} onClick={()=>setSection(v)} key={v}>{l}{v==='sellers'&&pending?` (${pending})`:v==='payments'&&pendingPay?` (${pendingPay})`:''}</button>)}</div>{section==='overview'&&<><div className="stats-grid"><Stat label="Registered members" value={users.length}/><Stat label="Approved sellers" value={users.filter(u=>u.seller_status==='approved').length}/><Stat label="Pending applications" value={pending}/><Stat label="Pending payments" value={pendingPay}/></div><div className="panel"><h3>Owner responsibilities</h3><ul className="checklist"><li>Review and approve every seller application.</li><li>Verify bank transfers and manual EcoCash payments.</li><li>Monitor listings, reports and member accounts.</li><li>Review payment records and subscription statuses.</li></ul></div></>}{section==='analytics'&&<OwnerAnalytics/>}{section==='seller-reviews'&&<OwnerSellerReviews onChanged={onReviewsChanged}/>}{section==='paynow-test'&&<PaynowTestCheckout/>}{section==='paynow-live'&&<OwnerPaynowCheckout onConfirmed={reload}/>}{section==='subscriptions'&&<OwnerSubscriptions onChecked={reload}/>}{section==='reports'&&<OwnerReports listings={listings} users={users} onManageListings={()=>setSection('listings')}/>}{section==='listings'&&<div className="panel"><div className="section-head"><div><h3>Advertisements / Listings</h3><p className="muted">Review and manage advertisements submitted by approved sellers.</p></div><button className="btn btn-outline" onClick={reload}>Refresh</button></div>{listings.length?listings.map(item=><div className="review-row" key={item.id}><div><b>{item.title}</b><p>{item.profiles?.full_name||'Seller'} · {item.kind} · {item.category} · {item.location}</p><p>{item.price==null?'Contact for price':money(item.price)} · {item.price_type}</p><small>{item.description}</small>{item.status==='published'&&item.profiles&&!sellerEligible(item.profiles)?<span className="membership-badge membership-expired">Paused (seller eligibility)</span>:<Status value={item.status}/>}</div><div className="row-actions">{(photoPaths(item).length>0||item.image_url)&&<button className="btn btn-outline" onClick={()=>setPhotoListing(item)}>View photos</button>}{item.status!=='published'&&<button className="btn btn-primary" onClick={()=>onListingStatus(item.id,'published')}>Publish</button>}{item.status==='published'&&<button className="btn btn-outline" onClick={()=>onListingStatus(item.id,'hidden')}>Hide</button>}{item.status!=='sold'&&item.status!=='removed'&&<button className="btn btn-outline" onClick={()=>onListingStatus(item.id,'sold')}>Mark sold</button>}{item.status!=='removed'&&<button className="btn btn-danger" onClick={()=>onListingStatus(item.id,'removed')}>Remove</button>}</div></div>):<p className="muted">No advertisements have been submitted yet.</p>}</div>}{section==='sellers'&&<div className="panel"><h3>Seller applications</h3>{applications.length?applications.map(a=><div className="review-row" key={a.id}><div><b>{a.business_name}</b><p>{a.profiles?.full_name} · {a.category}</p><small>{a.description}</small><Status value={a.status}/></div>{a.status==='pending'&&<div className="row-actions"><button className="btn btn-primary" onClick={()=>onSeller(a.id,'approved')}>Approve</button><button className="btn btn-danger" onClick={()=>onSeller(a.id,'rejected')}>Reject</button></div>}</div>):<p className="muted">No seller applications yet.</p>}</div>}{section==='payments'&&<div className="panel"><h3>Payment verification</h3>{payments.length?payments.map(p=><div className="review-row" key={p.id}><div><b>{p.profiles?.full_name||'Member'} · {money(p.amount)}</b><p>{p.plan} plan · {p.method==='paynow'?'Paynow • automatically verified':p.method} · Ref: {p.reference}</p><Status value={p.status}/></div>{p.status==='pending'&&p.method!=='paynow'&&<div className="row-actions"><button className="btn btn-primary" onClick={()=>onPayment(p.id,'confirmed')}>Confirm</button><button className="btn btn-danger" onClick={()=>onPayment(p.id,'rejected')}>Reject</button></div>}</div>):<p className="muted">No payments submitted yet.</p>}</div>}{section==='users'&&<div className="panel"><h3>Registered members</h3>{users.map(u=><div className="review-row" key={u.id}><div><b>{u.full_name||u.email}</b><p>{u.email} · {u.role} · {u.seller_status||'buyer'}</p><Status value={u.account_status||'active'}/></div>{u.role!=='owner'&&<button className="btn btn-outline" onClick={()=>onSuspend(u.id,u.account_status!=='suspended')}>{u.account_status==='suspended'?'Reactivate':'Suspend'}</button>}</div>)}</div>}{section==='promotion'&&<div className="panel"><h3>30-day advertising promotion</h3><p className="muted">Offer one month of free membership to attract new buyers and sellers. This is separate from the standard paid plans and can be switched on or off by the owner.</p><div className="promo-admin"><div><b>Promotional access</b><p className="muted">Duration: 30 days · Redemptions: {promoRedemptions||0}</p><Status value={promotion?.enabled?'active':'inactive'}/></div><button className={`btn ${promotion?.enabled?'btn-danger':'btn-primary'}`} onClick={()=>onPromotion(!promotion?.enabled)}>{promotion?.enabled?'Turn promotion off':'Turn promotion on'}</button></div><ul className="checklist"><li>One redemption per registered account.</li><li>Buyer or approved seller membership can be selected.</li><li>Seller approval remains mandatory before publishing adverts.</li><li>At the end of 30 days, members must pay $1 or $5 to continue.</li><li>Existing paid subscriptions are not overwritten by a promotion.</li></ul></div>}{photoListing&&<Modal title="Advertisement photos" close={()=>setPhotoListing(null)}><h3>{photoListing.title}</h3><ListingGallery key={photoListing.id} item={photoListing} viewerKey="owner"/></Modal>}</section>}
const REPORT_REASONS=['Suspected scam or fraud','Misleading description or price','Prohibited or unsafe item','Inappropriate content','Duplicate or spam','Other'];
const reportStatus=s=>({open:'Open',in_review:'Under review',resolved:'Resolved',dismissed:'Dismissed'}[s]||s);
function ReportStatus({status}){return <span className={'report-status report-'+status}>{reportStatus(status)}</span>}
function ReportAdvertisement({listing,tell}){
 const [open,setOpen]=useState(false),[reason,setReason]=useState(''),[details,setDetails]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[sent,setSent]=useState(false);
 async function submit(e){e.preventDefault();if(busy||sent)return;setBusy(true);setMessage('');try{
  const {error}=await supabase.rpc('submit_advertisement_report',{p_listing_id:listing.id,p_reason:reason,p_details:details.trim()||null});
  if(error){setMessage(error.message);return}
  setSent(true);setOpen(false);tell('Report submitted privately to the marketplace owner.');
 }catch(e){setMessage(e.message||'Could not submit your report. Please try again.')}finally{setBusy(false)}}
 return <div className="report-area">{sent?<p className="success-text" role="status"><CheckCircle size={17}/> Report submitted. Check My account for updates.</p>:!open?<button type="button" className="btn btn-danger full" onClick={()=>setOpen(true)}><Flag size={16}/> Report advertisement</button>:<form className="form report-form" onSubmit={submit}>
 <div className="report-heading"><h3>Report advertisement</h3><button type="button" className="iconbtn" aria-label="Cancel report" onClick={()=>setOpen(false)} disabled={busy}><X size={18}/></button></div>
 <p className="muted">Your complaint will be reviewed privately by the marketplace owner, not shared with the seller.</p>
 <label>Reason<select required value={reason} onChange={e=>setReason(e.target.value)}><option value="">Select a reason</option>{REPORT_REASONS.map(r=><option key={r}>{r}</option>)}</select></label>
 <label>Details {reason==='Other'?'(required)':'(optional)'}<textarea rows={3} maxLength={2000} required={reason==='Other'} value={details} onChange={e=>setDetails(e.target.value)} placeholder="Explain the issue. Do not include passwords or financial account details."/></label>
 {message&&<p className="report-error" role="alert">{message}</p>}
 <button className="btn btn-danger full" disabled={busy||!reason}>{busy?'Submitting…':'Submit report'}</button></form>}</div>
}
function MyReports({userId}){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 async function load(){setLoading(true);setError('');try{const {data,error}=await supabase.from('reports').select('id,listing_title,reason,details,status,review_note,created_at,reviewed_at').eq('reporter_id',userId).order('created_at',{ascending:false});if(error)throw error;setRows(data||[])}catch(e){setError(e.message||'Unable to load reports.')}finally{setLoading(false)}}
 useEffect(()=>{load()},[userId]);
 return <div className="panel payment-history"><div className="section-head"><h3>My reports</h3><button className="btn btn-outline" onClick={load} disabled={loading}>Refresh</button></div>
 {error?<p className="report-error" role="alert">{error}</p>:loading?<p className="muted">Loading reports…</p>:!rows.length?<p className="muted">You have not reported any advertisements.</p>:rows.map(r=><article className="report-history-row" key={r.id}><div className="report-heading"><b>{r.listing_title||'Advertisement'}</b><ReportStatus status={r.status}/></div><p>{r.reason}</p>{r.details&&<p className="muted report-text">{r.details}</p>}{r.review_note&&<p className="report-response"><b>Owner response:</b> {r.review_note}</p>}<small className="muted">{new Date(r.created_at).toLocaleString()}</small></article>)}</div>
}
function OwnerReports({listings,users,onManageListings}){
 const [rows,setRows]=useState([]),[filter,setFilter]=useState('active'),[error,setError]=useState(''),[success,setSuccess]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(null),[notes,setNotes]=useState({});
 async function load(){setLoading(true);setError('');try{const {data,error}=await supabase.from('reports').select('id,reporter_id,listing_id,listing_title,reason,details,status,review_note,created_at,reviewed_at').order('created_at',{ascending:false});if(error)throw error;setRows(data||[])}catch(e){setError(e.message||'Unable to load reports.')}finally{setLoading(false)}}
 useEffect(()=>{load()},[]);
 async function review(row,status){if(busy)return;if(status!=='in_review'&&!window.confirm('Mark this complaint as '+reportStatus(status).toLowerCase()+'?'))return;setBusy(row.id);setError('');setSuccess('');try{
 const {error}=await supabase.rpc('owner_review_advertisement_report',{p_report_id:row.id,p_status:status,p_review_note:(notes[row.id]??row.review_note??'').trim()||null});if(error)throw error;
 setSuccess('Report updated. The reporting member has been notified.');setNotes(n=>{const next={...n};delete next[row.id];return next});await load();
 }catch(e){setError(e.message||'Unable to update report.')}finally{setBusy(null)}}
 const pending=rows.filter(r=>['open','in_review'].includes(r.status)).length;
 const visible=rows.filter(r=>filter==='all'||(filter==='active'?['open','in_review'].includes(r.status):r.status===filter));
 return <div className="panel"><div className="section-head"><div><h3>Advertisement reports</h3><p className="muted">{pending} active complaint{pending===1?'':'s'}. Review the details before taking action.</p></div><button className="btn btn-outline" disabled={loading||!!busy} onClick={load}>Refresh</button></div>
 <div className="report-toolbar"><label>Show reports <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="active">Open and under review</option><option value="all">All reports</option><option value="open">Open</option><option value="in_review">Under review</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option></select></label><button className="btn btn-outline" onClick={onManageListings}>Manage advertisements</button></div>
 {error&&<p className="report-error" role="alert">{error}</p>}{success&&<p className="success-text" role="status">{success}</p>}
 {loading?<p className="muted">Loading reports…</p>:!visible.length?<div className="empty"><Flag size={30}/><h3>No reports in this view</h3></div>:visible.map(r=>{const advert=listings.find(l=>l.id===r.listing_id),reporter=users.find(u=>u.id===r.reporter_id),active=['open','in_review'].includes(r.status);return <article className="report-review-card" key={r.id}>
 <div className="report-heading"><h4>{r.listing_title||advert?.title||'Advertisement'}</h4><ReportStatus status={r.status}/></div>
 <p className="muted">Reported by: {reporter?.full_name||reporter?.email||r.reporter_id} · {new Date(r.created_at).toLocaleString()}</p>
 <p><b>Reason:</b> {r.reason}</p>{r.details&&<p className="report-text">{r.details}</p>}
 {advert&&<p className="muted">Advertisement status: {advert.status} · Seller: {advert.profiles?.full_name||'Marketplace seller'}</p>}
 {active?<div className="form"><label>Response to reporting member (optional)<textarea maxLength={1000} rows={2} value={notes[r.id]??r.review_note??''} onChange={e=>setNotes(n=>({...n,[r.id]:e.target.value}))} placeholder="Explain the review outcome. This note is visible to the reporter."/></label>
 <div className="report-actions">{r.status==='open'&&<button className="btn btn-outline" disabled={!!busy} onClick={()=>review(r,'in_review')}>Start review</button>}<button className="btn btn-primary" disabled={!!busy} onClick={()=>review(r,'resolved')}>Resolve</button><button className="btn btn-outline" disabled={!!busy} onClick={()=>review(r,'dismissed')}>Dismiss</button></div></div>:r.review_note&&<p className="report-response"><b>Owner response:</b> {r.review_note}</p>}
 </article>})}</div>
}
const ANALYTICS_GROUPS=[
 ['Membership','membership',[
  ['registered','Registered members','count'],
  ['active_buyers','Active buyer memberships','count'],
  ['approved_sellers','Approved sellers','count'],
  ['active_sellers','Active approved seller memberships','count'],
  ['active_subscriptions','Active subscriptions','count'],
  ['expired_subscriptions','Expired subscriptions','count'],
  ['pending_applications','Pending seller applications','count'],
  ['suspended_members','Suspended members','count']
 ]],
 ['Subscription payments','revenue',[
  ['confirmed_usd','Confirmed revenue (all time)','usd'],
  ['current_month_usd','Confirmed revenue this month','usd'],
  ['pending_usd','Pending amount (not revenue)','usd'],
  ['confirmed_payments','Confirmed payment records','count'],
  ['pending_payments','Pending payment records','count'],
  ['rejected_payments','Rejected payment records','count'],
  ['buyer_revenue_usd','Buyer plan revenue','usd'],
  ['seller_revenue_usd','Seller plan revenue','usd'],
  ['ecocash_revenue_usd','EcoCash revenue','usd'],
  ['bank_revenue_usd','Bank transfer revenue','usd']
 ]],
 ['Advertisements','advertisements',[
  ['total','Total advertisements','count'],
  ['published','Visible published advertisements','count'],
  ['paused','Paused (seller eligibility)','count'],
  ['hidden','Hidden','count'],
  ['sold','Marked sold','count'],
  ['removed','Removed','count'],
  ['draft','Drafts','count']
 ]],
 ['Engagement and safety','engagement',[
  ['enquiries','Buyer enquiries','count'],
  ['saved_favourites','Currently saved favourites','count'],
  ['reports','Reports submitted','count'],
  ['active_reports','Open / under-review reports','count'],
  ['resolved_reports','Resolved reports','count'],
  ['dismissed_reports','Dismissed reports','count']
 ]]
];
const ANALYTICS_TRENDS=[
 ['registrations','New member registrations','count'],
 ['revenue_usd','Confirmed revenue','usd'],
 ['payments','Confirmed USD payments','count'],
 ['created_listings','New advertisements','count'],
 ['enquiries','Buyer enquiries','count']
];
const analyticsNumber=v=>Number.isFinite(Number(v))?Number(v):0;
const analyticsDisplay=(v,unit)=>unit==='usd'?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:2}).format(analyticsNumber(v)):new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(analyticsNumber(v));
const analyticsMonth=m=>new Intl.DateTimeFormat('en-GB',{month:'short',year:'2-digit',timeZone:'UTC'}).format(new Date(m+'-01T00:00:00Z'));
function analyticsCsv(data,months){
 const rows=[['Section','Metric','Period','Value','Unit']];
 rows.push(['Snapshot','Generated at (ISO UTC)','',data.as_of,'timestamp']);
 for(const [section,group,metrics] of ANALYTICS_GROUPS){
  for(const [key,label,unit] of metrics){rows.push([section,label,key==='current_month_usd'?data.current_month:'Snapshot / all time',analyticsNumber(data[group]?.[key]),unit==='usd'?'USD':'count'])}
 }
 rows.push(['Data quality','Confirmed USD payments missing a valid confirmation date','Excluded from monthly totals',analyticsNumber(data.revenue?.undated_confirmed_usd_payments),'count']);
 rows.push(['Data quality','Other-currency confirmed or pending payments','Excluded from USD totals',analyticsNumber(data.revenue?.excluded_other_currency_payments),'count']);
 for(const month of months){for(const [key,label,unit] of ANALYTICS_TRENDS){rows.push(['Monthly trends',label,month.month,analyticsNumber(month[key]),unit==='usd'?'USD':'count'])}}
 const escapeCell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 return '\uFEFF'+rows.map(r=>r.map(escapeCell).join(',')).join('\r\n');
}
function AnalyticsTrend({title,rows,metric,unit,color}){
 const max=Math.max(0,...rows.map(m=>analyticsNumber(m[metric])));
 return <div className="panel analytics-trend"><h3>{title}</h3><p className="muted">{unit==='usd'?'USD · by confirmation date':'Count · by creation date'}</p>
  <div className="analytics-bars">{rows.map(row=>{const value=analyticsNumber(row[metric]);return <div className="analytics-bar-row" key={row.month}>
   <span className="analytics-month">{analyticsMonth(row.month)}</span>
   <div className="analytics-bar-track" aria-hidden="true"><div className={'analytics-bar-fill '+color} style={{width:max?((value/max)*100)+'%':'0%'}}/></div>
   <b className="analytics-bar-value">{analyticsDisplay(value,unit)}</b>
  </div>})}</div>
  {max===0&&<p className="muted analytics-chart-note">No activity recorded in this period.</p>}
 </div>
}
function AnalyticsMetricGroup({title,group,metrics,data}){
 return <div className="panel analytics-breakdown"><h3>{title}</h3><dl>{metrics.map(([key,label,unit])=><div className="analytics-metric-line" key={key}><dt>{label}</dt><dd>{analyticsDisplay(data[group]?.[key],unit)}</dd></div>)}</dl></div>
}
function OwnerAnalytics(){
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[range,setRange]=useState(6);
 async function load(){
  setLoading(true);setError('');
  try{
   const {data:result,error:rpcError}=await supabase.rpc('owner_marketplace_analytics');
   if(rpcError)throw rpcError;
   if(!result||!Array.isArray(result.months)||!result.membership||!result.revenue||!result.advertisements||!result.engagement)throw new Error('Analytics returned an unexpected response.');
   setData(result);
  }catch(e){setError(e.message||'Could not load marketplace analytics.')}finally{setLoading(false)}
 }
 useEffect(()=>{load()},[]);
 const months=(data?.months||[]).slice(-range);
 function download(){
  if(!data)return;
  const blob=new Blob([analyticsCsv(data,months)],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='zenith-hub-analytics-'+data.current_month+'.csv';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const cards=data?[
  ['Registered members',data.membership.registered,'count','Excludes the owner account',UserRound],
  ['Active subscriptions',data.membership.active_subscriptions,'count','Current, unexpired memberships',ShieldCheck],
  ['Confirmed revenue this month',data.revenue.current_month_usd,'usd',analyticsMonth(data.current_month)+' · to date',CreditCard],
  ['Published advertisements',data.advertisements.published,'count','Currently eligible and visible',Package],
 ]:[];
 return <div className="analytics-page">
  <div className="section-head analytics-header"><div><h3>Marketplace analytics</h3><p className="muted">Membership, subscription payments, advertisements and engagement.</p></div><div className="analytics-actions"><button className="btn btn-outline" onClick={load} disabled={loading}>{loading?'Refreshing…':'Refresh'}</button><button className="btn btn-primary" onClick={download} disabled={!data||loading||!!error}>Download CSV</button></div></div>
  {error&&<p className="report-error" role="alert">{error}{data?' Showing the last successful snapshot. Refresh to try again.':''}</p>}
  {loading&&!data?<div className="panel" role="status">Loading analytics…</div>:data?<>
  <p className="analytics-timestamp">Snapshot: {new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Harare'}).format(new Date(data.as_of))} CAT · USD</p>
  <div className="analytics-kpis">{cards.map(([label,value,unit,detail,Icon])=><article className="analytics-kpi" key={label}><div className="analytics-kpi-top"><span>{label}</span><span className="analytics-kpi-icon"><Icon size={18}/></span></div><strong>{analyticsDisplay(value,unit)}</strong><small>{detail}</small></article>)}</div>
  <div className="section-head analytics-period"><div><h3>Monthly performance</h3><p className="muted">Calendar months in Zimbabwe time. The current month is partial.</p></div><label>Trend period <select value={range} onChange={e=>setRange(Number(e.target.value))}><option value={6}>Last 6 months</option><option value={12}>Last 12 months</option></select></label></div>
  <div className="analytics-grid"><AnalyticsTrend title="Member registrations" rows={months} metric="registrations" unit="count" color="analytics-blue"/><AnalyticsTrend title="Confirmed subscription revenue" rows={months} metric="revenue_usd" unit="usd" color="analytics-green"/></div>
  <div className="panel analytics-table-panel"><h3>Monthly activity breakdown</h3><div className="analytics-table-scroll"><table className="analytics-table"><thead><tr><th>Month</th><th>Registrations</th><th>Revenue (USD)</th><th>USD payments</th><th>New adverts</th><th>Enquiries</th></tr></thead><tbody>{months.map(m=><tr key={m.month}><th scope="row">{analyticsMonth(m.month)}</th><td>{analyticsDisplay(m.registrations,'count')}</td><td>{analyticsDisplay(m.revenue_usd,'usd')}</td><td>{analyticsDisplay(m.payments,'count')}</td><td>{analyticsDisplay(m.created_listings,'count')}</td><td>{analyticsDisplay(m.enquiries,'count')}</td></tr>)}</tbody></table></div></div>
  <div className="analytics-grid">{ANALYTICS_GROUPS.map(([title,group,metrics])=><AnalyticsMetricGroup key={group} title={title} group={group} metrics={metrics} data={data}/>)}</div>
  <div className="analytics-method"><h4>How these figures are calculated</h4><ul><li>Revenue is the total of records currently marked confirmed in USD, not projected subscriptions or free promotional periods. Pending, rejected, reversed and refunded payments are excluded from revenue.</li><li>Monthly revenue uses the payment confirmation date. Monthly registrations, adverts and enquiries use creation dates of records still in the database.</li><li>Active memberships require an active account, active subscription and future expiry date. Member counts exclude the owner; test accounts and test payments are included if recorded.</li><li>CSV contains the snapshot totals and the selected {range}-month trend period, without individual member details.</li></ul>
   {analyticsNumber(data.revenue.undated_confirmed_usd_payments)>0&&<p className="report-error">{data.revenue.undated_confirmed_usd_payments} confirmed USD payment record(s) have no valid confirmation date. Included in all-time revenue, but excluded from monthly revenue.</p>}
   {analyticsNumber(data.revenue.excluded_other_currency_payments)>0&&<p className="report-error">{data.revenue.excluded_other_currency_payments} confirmed or pending non-USD payment record(s) are excluded from USD amounts.</p>}
  </div>
  </>:!error?<div className="panel">No analytics snapshot available.</div>:null}
 </div>
}
function Stat({label,value}){return <div className="stat"><span>{label}</span><b>{value}</b></div>}
function Status({value}){const cls=['confirmed','approved','active'].includes(value)?'good':['pending'].includes(value)?'wait':['rejected','suspended'].includes(value)?'bad':'neutral';return <span className={`status ${cls}`}>{value}</span>}
function Modal({title,close,children}){return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="iconbtn" onClick={close}><X/></button></div>{children}</div></div>}
function Field({label,name,type='text',...props}){return <label>{label}<input name={name} type={type} {...props}/></label>}

createRoot(document.getElementById('root')).render(<App/>);


// Owner-only sandbox. Never writes confirmed payments or real membership states.
function PaynowTestCheckout(){
 const [plan,setPlan]=useState('buyer'),[rows,setRows]=useState([]),[enabled,setEnabled]=useState(false);
 const [busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const actionLock=useRef(false);
 const requestId=useRef(null);
 async function call(body){
   const {data,error:invokeError}=await supabase.functions.invoke('paynow-test',{body});
   if(invokeError){
     let message=invokeError.message||'Could not contact the test payment function.';
     try{const detail=await invokeError.context?.json();if(detail?.error)message=detail.error}catch{}
     throw new Error(message);
   }
   if(data?.error)throw new Error(data.error);
   return data;
 }
 async function load(){
   const response=await call({action:'list'});
   setEnabled(response.enabled===true);
   setRows(response.rows||[]);
 }
 async function run(label,task){
   if(actionLock.current)return;
   actionLock.current=true;
   setBusy(label);setError('');setNotice('');
   try{await task()}catch(e){setError(e.message||'Payment test failed.');try{await load()}catch{}}
   finally{actionLock.current=false;setBusy('')}
 }
 useEffect(()=>{run('load',load)},[]);
 async function start(e){
   e.preventDefault();
   if(!enabled||!window.confirm('Confirm the Paynow integration is in TEST mode. No real payment should be made. Start the simulated checkout?'))return;
   await run('start',async()=>{
     if(!requestId.current)requestId.current=photoUuid();
     const result=await call({action:'start',plan,id:requestId.current});
     requestId.current=null;
     setNotice('Test checkout created. Open Paynow, sign in with your Paynow merchant account and select the faked test payment option.');
     await load();
   });
 }
 async function check(row){
   await run(row.id,async()=>{
     await call({action:'check',id:row.id});
     await load();
   });
 }
 function safeCheckout(raw){
   try{const u=new URL(raw);return u.protocol==='https:'&&['www.paynow.co.zw','paynow.co.zw'].includes(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:null}catch{return null}
 }
 const labels={starting:'Starting',pending:'Awaiting test payment',paid_test:'Test payment verified',cancelled:'Cancelled',failed:'Failed',attention:'Needs review'};
 return <div className="paynow-test-page">
  <div className="panel">
   <div className="section-head"><div><h3>Paynow test checkout</h3><p className="muted">Owner-only sandbox · no real payment or membership activation</p></div><button className="btn btn-outline" disabled={!!busy} onClick={()=>run('load',load)}>{busy==='load'?'Loading…':'Refresh'}</button></div>
   <div className="paynow-sandbox-banner"><ShieldCheck size={21}/><div><b>TEST MODE ONLY</b><p>Confirm that your Paynow integration is still in test mode. Use the simulated payment option, never your real payment details. Test records do not contribute to revenue or subscription expiry.</p></div></div>
   {!enabled&&<p className="muted">Checkout is disabled until the server is configured for testing.</p>}
   <form className="form paynow-test-form" onSubmit={start}>
    <label>Membership plan<select value={plan} disabled={!!busy||!!requestId.current} onChange={e=>setPlan(e.target.value)}><option value="buyer">Buyer membership — $1/month</option><option value="seller">Seller membership — $5/month</option></select></label>
    <label>Amount (USD)<input value={plan==='buyer'?'1.00':'5.00'} readOnly/></label>
    <label>Payment method<input value="Paynow secure test checkout" readOnly/></label>
    <p className="muted">Choose the simulated payment method on Paynow. Direct mobile wallet authorization will be enabled only after the live merchant setup is confirmed.</p>
    <button className="btn btn-primary full" disabled={!enabled||!!busy}>{busy==='start'?'Creating test checkout…':requestId.current?'Recover checkout':'Start test payment'}</button>
   </form>
   {error&&<p role="alert" className="report-error">{error}</p>}
   {notice&&<p role="status" className="success-text">{notice}</p>}
  </div>
  <div className="panel">
   <h3>Test transaction history</h3>
   <p className="muted">Open a pending checkout in a new tab. After completing the simulation, return here and select Check status. Verified Paynow callbacks also update this history.</p>
   {rows.length===0?<p className="muted">No sandbox transactions yet.</p>:rows.map(row=><article className="paynow-transaction" key={row.id}>
    <div className="paynow-transaction-info"><b>{row.plan==='buyer'?'Buyer':'Seller'} membership · {money(row.amount)} USD</b><span className={'paynow-state '+(row.status==='paid_test'?'paynow-paid':'')}>{labels[row.status]||row.status}</span><small className="muted">{new Date(row.created_at).toLocaleString()}</small><small className="muted paynow-reference">Ref: {row.reference}</small>{row.paynow_reference&&<small className="muted">Paynow ref: {row.paynow_reference}</small>}{row.provider_status&&<small className="muted">Gateway status: {row.provider_status}</small>}</div>
    <div className="paynow-transaction-actions">{safeCheckout(row.checkout_url)&&<a className="btn btn-primary" href={safeCheckout(row.checkout_url)} target="_blank" rel="noopener noreferrer">Open Paynow</a>}{row.can_check&&<button className="btn btn-outline" disabled={!!busy} onClick={()=>check(row)}>{busy===row.id?'Checking…':'Check status'}</button>}</div>
   </article>)}
  </div>
 </div>
}


const checkoutLabels={starting:'Starting',pending:'Awaiting payment',paid:'Payment verified',test_paid:'Test payment verified',cancelled:'Cancelled',failed:'Failed',attention:'Needs review',refunded:'Refunded',reversed:'Reversed'};
const checkoutChannels={ecocash:'EcoCash',onemoney:'OneMoney',hosted:'Paynow secure checkout'};
function OwnerPaynowCheckout({onConfirmed}){
 const [plan,setPlan]=useState('buyer');
 return <CustomerPaynowCheckout profile={{role:'owner',seller_status:'approved'}} plan={plan} onPlan={setPlan} onConfirmed={onConfirmed} ownerReview/>;
}
function CustomerPaynowCheckout({profile,plan,onPlan,onConfirmed,ownerReview=false}){
 const [state,setState]=useState({mode:null,enabled:false,methods:[],rows:[]});
 const [method,setMethod]=useState('ecocash'),[phone,setPhone]=useState(profile?.phone||''),[scenario,setScenario]=useState('0771111111');
 const [busy,setBusy]=useState(''),[error,setError]=useState(''),[message,setMessage]=useState('');
 const lock=useRef(false),started=useRef(null),seen=useRef(new Set()),active=useRef(true),onConfirmedRef=useRef(onConfirmed);
 onConfirmedRef.current=onConfirmed;
 async function call(body){
   const {data,error:e}=await supabase.functions.invoke('paynow-live',{body});
   if(e){let detail=e.message;try{detail=(await e.context?.json())?.error||detail}catch{}throw new Error(detail||'Payment service unavailable.');}
   if(data?.error)throw new Error(data.error);return data;
 }
 async function load(){
   const result=await call({action:'list',ownerReview});
   if(!active.current)return;
   const fresh=(result.rows||[]).filter(r=>r.status==='paid'&&!seen.current.has(r.id));
   (result.rows||[]).filter(r=>r.status==='paid').forEach(r=>seen.current.add(r.id));
   setState(result);
   if(fresh.length)await onConfirmedRef.current?.();
 }
 async function run(label,task){
   if(lock.current)return;
   lock.current=true;setBusy(label);setError('');setMessage('');
   try{await task()}catch(e){if(active.current)setError(e.message||'Payment service unavailable.');try{await load()}catch{}}
   finally{lock.current=false;if(active.current)setBusy('')}
 }
 useEffect(()=>{
   active.current=true;run('load',load);
   // Refresh the database ledger, not the upstream provider. Callbacks update it.
   const refresh=()=>{if(document.visibilityState==='visible'&&!lock.current)load().catch(()=>{})};
   const timer=setInterval(refresh,10000);window.addEventListener('focus',refresh);
   return()=>{active.current=false;clearInterval(timer);window.removeEventListener('focus',refresh)}
 },[]);
 useEffect(()=>{if(state.methods?.length&&!state.methods.includes(method))setMethod(state.methods[0])},[state.methods,method]);
 const isSandbox=state.mode==='sandbox';
 const unresolved=state.rows.some(r=>['starting','pending','attention'].includes(r.status)&&!r.payment_id&&r.mode===state.mode&&(!ownerReview||r.mode==='sandbox'));
 const blockedSeller=!isSandbox&&plan==='seller'&&profile.seller_status!=='approved';
 async function submit(e){
   e.preventDefault();
   if(!state.enabled||unresolved||blockedSeller)return;
   const selectedPhone=method==='hosted'?null:isSandbox?scenario:phone;
   if(!window.confirm(isSandbox?'Start a simulated Paynow payment? Do not use real payment credentials.':`Authorize a one-time US$${plan==='buyer'?'1.00':'5.00'} membership payment? You must approve it through Paynow or your mobile wallet. A different plan takes effect on confirmation and retains existing membership time.`))return;
   await run('start',async()=>{
     const request={id:photoUuid(),mode:state.mode,channel:method,plan,phone:selectedPhone};
     // Retain the request id if a response is lost. Do not start a new charge.
     if(!started.current)started.current=request;
     await call({action:'start',...started.current});
     started.current=null;
     await load();setMessage(isSandbox?'Test initiated. Wait for the simulated response or open Paynow below.':'Payment requested. Approve on your phone or open Paynow below, then check the status.');
   })
 }
 async function recover(){
   if(!started.current)return;
   await run('recover',async()=>{
     await call({action:'start',...started.current});
     started.current=null;await load();setMessage('Checkout recovered. Check transaction history.');
   })
 }
 async function check(row){
   await run(row.id,async()=>{await call({action:'check',id:row.id});await load()})
 }
 function safeLink(raw){
   try{const u=new URL(raw);return u.protocol==='https:'&&['www.paynow.co.zw','paynow.co.zw'].includes(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:null}catch{return null}
 }
 return <div className="customer-paynow">
   <div className="paynow-customer-header"><CreditCard size={21}/><div><h3>{ownerReview?'Paynow checkout centre':'Pay membership online'}</h3><p className="muted">{isSandbox?'Owner sandbox — no real charges or membership changes.':'Secure one-time payment. No automatic monthly debit.'}</p></div></div>
   {isSandbox&&<div className="paynow-sandbox-banner"><ShieldCheck size={20}/><div><b>Sandbox only</b><p>Use the Paynow test numbers or the hosted simulated checkout. Do not authorize real transfers.</p></div></div>}
   {state.mode&&!state.enabled&&!isSandbox&&<p className="muted">Online payments are not available yet. Use the manual payment option below.</p>}
   {state.mode&&!state.enabled&&isSandbox&&<p className="muted">Sandbox disabled. Check PAYNOW_TEST_MODE in the function secrets.</p>}
   {state.enabled&&<form className="form" onSubmit={submit}>
     <label>Membership plan<select value={plan} onChange={e=>onPlan(e.target.value)} disabled={!!busy||!!started.current||unresolved}><option value="buyer">Buyer — US$1 / 30 days</option><option value="seller" disabled={!isSandbox&&profile.seller_status!=='approved'}>Seller — US$5 / 30 days</option></select></label>
     <label>Amount payable (USD)<input type="text" value={plan==='buyer'?'1.00':'5.00'} readOnly/></label>
     <label>Payment method<select value={method} onChange={e=>setMethod(e.target.value)} disabled={!!busy||!!started.current||unresolved}>{state.methods.map(m=><option key={m} value={m}>{checkoutChannels[m]}</option>)}</select></label>
     {method!=='hosted'&&(isSandbox?<label>Test outcome<select value={scenario} onChange={e=>setScenario(e.target.value)} disabled={!!busy||!!started.current||unresolved}><option value="0771111111">Successful payment</option><option value="0772222222">Delayed success</option><option value="0773333333">Customer cancelled</option><option value="0774444444">Insufficient balance</option></select></label>:<label>Mobile wallet number<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} required placeholder="07XXXXXXXX" disabled={!!busy||!!started.current||unresolved}/></label>)}
     {blockedSeller&&<p className="muted">Seller approval is required before buying seller membership.</p>}
     {unresolved&&<p className="membership-warning">An earlier checkout is unresolved. Check its status below before starting another payment.</p>}
     <button className="btn btn-primary full" disabled={!!busy||!state.enabled||unresolved||blockedSeller||!!started.current}>{busy==='start'?'Requesting payment…':isSandbox?'Start simulated checkout':`Pay US$${plan==='buyer'?'1.00':'5.00'}`}</button>
     {started.current&&<button type="button" className="btn btn-outline full" onClick={recover} disabled={!!busy}>Recover existing request</button>}
   </form>}
   {error&&<p role="alert" className="report-error">{error}</p>}
   {message&&<p role="status" className="success-text">{message}</p>}
   <div className="section-head"><h4>{ownerReview?'Online checkout records':'Online payment history'}</h4><button className="btn btn-outline" onClick={()=>run('load',load)} disabled={!!busy}>Refresh</button></div>
   {!state.rows.length?<p className="muted">No online checkout records.</p>:state.rows.map(row=><article className="paynow-transaction" key={row.id}>
     <div className="paynow-transaction-info"><b>{row.plan==='seller'?'Seller':'Buyer'} · US{money(row.amount)} · {checkoutChannels[row.channel]||row.channel}</b><span className={'paynow-state '+(['paid','test_paid'].includes(row.status)?'paynow-paid':'')}>{row.mode==='sandbox'?'TEST · ':''}{checkoutLabels[row.status]||row.status}</span>
      <small className="muted">{new Date(row.created_at).toLocaleString()}</small><small className="muted paynow-reference">Ref: {row.reference}</small>
      {row.provider_reference&&<small className="muted">Paynow ref: {row.provider_reference}</small>}{row.provider_status&&<small className="muted">Gateway: {row.provider_status}</small>}
      {row.payment_id&&<small className="muted paynow-reference">Receipt: {row.payment_id}</small>}{row.instructions&&<p className="muted">{row.instructions}</p>}
      {!row.can_check&&row.status==='attention'&&<small className="muted">Check this reference in the Paynow dashboard. Do not create another charge.</small>}
     </div>
     <div className="paynow-transaction-actions">{safeLink(row.checkout_url)&&<a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={safeLink(row.checkout_url)}>Open Paynow</a>}{row.can_check&&<button className="btn btn-outline" disabled={!!busy} onClick={()=>check(row)}>{busy===row.id?'Checking…':'Check status'}</button>}</div>
   </article>)}
  </div>
}


// 013 — reviews reflect prior enquiries, not independently verified purchases.
const REVIEW_PAGE_SIZE=10;
function SellerRatingStars({rating,size=15}){
 const filled=Math.max(0,Math.min(5,Math.round(Number(rating)||0)));
 return <span className="seller-rating-stars" aria-hidden="true">{Array.from({length:5},(_,i)=><Star key={i} size={size} fill={i<filled?'currentColor':'none'} className={i<filled?'filled':'unfilled'}/>)}</span>
}
function SellerRatingBadge({summary}){
 if(!summary)return null;
 const count=Number(summary.review_count)||0;
 if(!count)return <div className="seller-rating-badge no-ratings"><Star size={15}/> No seller ratings yet</div>;
 return <div className="seller-rating-badge" aria-label={`Seller rating ${Number(summary.average_rating).toFixed(1)} out of 5, ${count} reviews`}><Star size={15} fill="currentColor"/><b>{Number(summary.average_rating).toFixed(1)}</b><span>({count} {count===1?'review':'reviews'})</span></div>
}
function SellerReviewPanel({sellerId,viewerId,tell,onChanged,onSignIn,selfView=false}){
 const [data,setData]=useState(null),[offset,setOffset]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [score,setScore]=useState(0),[body,setBody]=useState(''),[saving,setSaving]=useState(false),[flag,setFlag]=useState(null),[flagReason,setFlagReason]=useState('');
 const seq=useRef(0),lock=useRef(false);
 const myReview=data?.my_review;
 const mine=viewerId===sellerId;
 const count=Number(data?.review_count)||0;
 async function load(page=offset){
   const current=++seq.current;
   setLoading(true);setError('');
   try{
     const {data:result,error:e}=await supabase.rpc('zh_seller_review_page',{p_seller_id:sellerId,p_offset:page,p_limit:REVIEW_PAGE_SIZE});
     if(e)throw e;
     if(current===seq.current){
       setData(result);
       if(page>0&&!result?.rows?.length)setOffset(Math.max(0,Math.floor(Math.max(0,(Number(result?.review_count)||0)-1)/REVIEW_PAGE_SIZE)*REVIEW_PAGE_SIZE));
     }
   }catch(e){if(current===seq.current)setError(e.message||'Could not load seller reviews.')}
   finally{if(current===seq.current)setLoading(false)}
 }
 useEffect(()=>{load(offset);return()=>{seq.current++}},[sellerId,viewerId,offset]);
 useEffect(()=>{setScore(Number(myReview?.rating)||0);setBody(myReview?.review_text||'')},[sellerId,viewerId,myReview?.id,myReview?.rating,myReview?.review_text,myReview?.withdrawn]);
 async function mutate(task){
   if(lock.current)return;
   lock.current=true;setSaving(true);setError('');
   try{await task()}
   catch(e){setError(e.message||'Could not save your review.')}
   finally{lock.current=false;setSaving(false)}
 }
 async function submit(e){
   e.preventDefault();
   if(!data?.can_review||score<1||score>5||body.length>1000)return;
   await mutate(async()=>{
     const {error:e}=await supabase.rpc('zh_submit_seller_review',{p_seller_id:sellerId,p_rating:score,p_review_text:body.trim()});
     if(e)throw e;
     tell?.(myReview?.hidden?'Review saved. It remains hidden until the owner restores it.':'Your seller review was saved.');
     setOffset(0);await load(0);onChanged?.();
   });
 }
 async function withdraw(){
   if(!window.confirm('Withdraw your review? It will no longer contribute to the public seller rating.'))return;
   await mutate(async()=>{
     const {error:e}=await supabase.rpc('zh_withdraw_seller_review',{p_seller_id:sellerId});
     if(e)throw e;
     tell?.('Your review was withdrawn.');setOffset(0);await load(0);onChanged?.();
   })
 }
 async function flagReview(e){
   e.preventDefault();if(!flag||flagReason.trim().length<5)return;
   await mutate(async()=>{
     const {error:e}=await supabase.rpc('zh_flag_seller_review',{p_review_id:flag.id,p_reason:flagReason.trim()});
     if(e)throw e;
     setFlag(null);setFlagReason('');tell?.('Review reported to the owner. Its public rating remains unchanged until moderation.');await load(offset);
   })
 }
 return <div className={'seller-review-panel '+(selfView?'seller-review-self':'')}>
   <div className="section-head seller-review-heading"><div><h3>{mine?'My seller reviews':'Seller ratings & reviews'}</h3><p className="muted">Reviews are from members who sent this seller an enquiry. Purchases are not independently verified.</p></div><button type="button" className="btn btn-outline" disabled={loading||saving} onClick={()=>load(offset)}>Refresh</button></div>
   {error&&<p role="alert" className="report-error">{error}</p>}
   {loading&&!data?<p className="muted">Loading reviews…</p>:data?.available?<>
    <div className="seller-review-score">
      {count>0?<><strong>{Number(data.average_rating).toFixed(1)}</strong><div><SellerRatingStars rating={data.average_rating} size={19}/><div className="muted">{count} {count===1?'enquiry-based review':'enquiry-based reviews'}</div></div></>:<div><SellerRatingStars rating={0} size={19}/><p className="muted">No public reviews yet.</p></div>}
    </div>
    {data.rows?.length>0&&<div className="seller-review-list">{data.rows.map(r=><article className="seller-review-row" key={r.id}>
      <div className="seller-review-row-top"><b>Marketplace member</b><SellerRatingStars rating={r.rating}/><span className="seller-review-numeric" aria-label={`${r.rating} out of 5 stars`}>{r.rating}/5</span></div>
      {r.review_text&&<p className="seller-review-text">{r.review_text}</p>}
      <small className="muted">{new Date(r.updated_at).toLocaleDateString()} · Enquiry-based review</small>
      {data.can_flag&&(r.flagged?<p className="muted">Reported to the owner</p>:r.flag_allowed?<button type="button" className="btn btn-outline review-flag-button" onClick={()=>{setFlag(r);setFlagReason('')}} disabled={saving}><Flag size={14}/> Report review</button>:<p className="muted">This version has already been reported.</p>)}
      {flag?.id===r.id&&<form className="form review-flag-form" onSubmit={flagReview}>
         <label>Why should the owner review this?<textarea value={flagReason} onChange={e=>setFlagReason(e.target.value)} rows="3" minLength={5} maxLength={500} required placeholder="Explain the policy or safety concern."/></label>
         <div className="row-actions"><button type="button" className="btn btn-outline" disabled={saving} onClick={()=>setFlag(null)}>Cancel</button><button type="submit" className="btn btn-danger" disabled={saving||flagReason.trim().length<5}>{saving?'Submitting…':'Report review'}</button></div>
      </form>}
    </article>)}</div>}
    {count>REVIEW_PAGE_SIZE&&<div className="seller-review-pagination"><button type="button" className="btn btn-outline" disabled={offset===0||loading||saving} onClick={()=>setOffset(Math.max(0,offset-REVIEW_PAGE_SIZE))}>Previous</button><span className="muted">Page {Math.floor(offset/REVIEW_PAGE_SIZE)+1} of {Math.ceil(count/REVIEW_PAGE_SIZE)}</span><button type="button" className="btn btn-outline" disabled={offset+REVIEW_PAGE_SIZE>=count||loading||saving} onClick={()=>setOffset(offset+REVIEW_PAGE_SIZE)}>Next</button></div>}
    {data.can_review&&!mine?<form className="form seller-review-form" onSubmit={submit}>
       <h4>{myReview?'Your review':'Review this seller'}</h4>
       {myReview?.hidden&&<p className="membership-warning">Your review is hidden by the owner. {myReview.moderation_reason||''} Editing it does not make it public.</p>}
       {myReview?.withdrawn&&<p className="muted">Your review is withdrawn. You can submit it again; any active moderation restriction remains.</p>}
       <label>Your star rating</label>
       <div className="review-star-picker" role="group" aria-label="Choose your rating">{[1,2,3,4,5].map(n=><button type="button" className={score>=n?'selected':''} aria-label={`Rate ${n} out of 5 stars`} aria-pressed={score===n} onClick={()=>setScore(n)} key={n} disabled={saving}><Star size={25} fill={score>=n?'currentColor':'none'}/></button>)}</div>
       <p className="muted">{score?['','Very poor','Poor','Fair','Good','Excellent'][score]:'Choose 1–5 stars.'}</p>
       <label>Review (optional)<textarea rows="4" maxLength={1000} value={body} onChange={e=>setBody(e.target.value)} placeholder="Describe your experience with the seller. Do not include phone numbers, addresses or other personal information."/></label>
       <small className="muted">{body.length}/1000 characters · Published without your account name</small>
       <div className="review-form-actions"><button className="btn btn-primary" type="submit" disabled={saving||score<1}>{saving?'Saving…':myReview?'Save review':'Submit review'}</button>{myReview&&!myReview.withdrawn&&<button className="btn btn-outline" type="button" disabled={saving} onClick={withdraw}>Withdraw my review</button>}</div>
    </form>:!mine&&!viewerId?<div className="seller-review-form"><p className="muted">Sign in and send this seller an enquiry before leaving a review.</p>{onSignIn&&<button type="button" className="btn btn-outline" onClick={onSignIn}>Sign in</button>}</div>:!mine&&viewerId&&!selfView?<p className="muted">An active member account and a prior enquiry to this seller are required to review.</p>:null}
   </>:data&&!data.available?<p className="muted">This seller's public reviews are currently unavailable.</p>:null}
 </div>
}
function OwnerSellerReviews({onChanged}){
 const [filter,setFilter]=useState('all'),[offset,setOffset]=useState(0),[data,setData]=useState({rows:[],total:0,flagged_count:0}),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [decision,setDecision]=useState(null),[reason,setReason]=useState(''),[saving,setSaving]=useState(false);
 const seq=useRef(0),lock=useRef(false);
 const size=25;
 async function load(){
   const current=++seq.current;setLoading(true);setError('');
   try{
     const {data:result,error:e}=await supabase.rpc('zh_owner_seller_reviews',{p_filter:filter,p_offset:offset,p_limit:size});
     if(e)throw e;
     if(current===seq.current){
       setData(result);
       if(offset>0&&!result?.rows?.length)setOffset(Math.max(0,Math.floor(Math.max(0,(Number(result?.total)||0)-1)/size)*size));
     }
   }catch(e){if(current===seq.current)setError(e.message||'Could not load moderation queue.')}
   finally{if(current===seq.current)setLoading(false)}
 }
 useEffect(()=>{load();return()=>{seq.current++}},[filter,offset]);
 function choose(row,action){setReason('');setDecision({row,action});setError('')}
 async function moderate(e){
   e.preventDefault();if(!decision||reason.trim().length<5||lock.current)return;
   lock.current=true;setSaving(true);setError('');
   try{
     const {error:e}=await supabase.rpc('zh_moderate_seller_review',{p_review_id:decision.row.id,p_action:decision.action,p_reason:reason.trim()});
     if(e)throw e;
     setDecision(null);setReason('');await load();onChanged?.();
   }catch(e){setError(e.message||'Could not moderate review.')}
   finally{lock.current=false;setSaving(false)}
 }
 return <div className="panel owner-review-page">
   <div className="section-head"><div><h3>Seller reviews</h3><p className="muted">Moderate inappropriate content or seller-reported reviews. The owner cannot alter star ratings or review text.</p></div><button type="button" className="btn btn-outline" disabled={loading||saving} onClick={load}>Refresh</button></div>
   <div className="review-admin-controls"><label>Filter reviews<select value={filter} onChange={e=>{setFilter(e.target.value);setOffset(0);setDecision(null)}} disabled={saving}><option value="all">All reviews</option><option value="flagged">Reported reviews</option><option value="visible">Public reviews</option><option value="hidden">Hidden by owner</option><option value="withdrawn">Withdrawn by reviewer</option></select></label><div className="review-admin-count"><b>{Number(data.flagged_count)||0}</b> reported</div></div>
   {error&&<p role="alert" className="report-error">{error}</p>}
   {loading?<p className="muted">Loading review queue…</p>:data.rows.length?data.rows.map(r=><article className="owner-review-row" key={r.id}>
     <div className="owner-review-main"><b>{r.seller_name}</b><span className="muted">Reviewer: {r.reviewer_name}</span><div className="seller-review-row-top"><SellerRatingStars rating={r.rating}/><b>{r.rating}/5</b><span className="paynow-state">{r.withdrawn_at?'Withdrawn':r.hidden_at?'Hidden':'Public'}</span>{r.flagged_at&&<span className="review-flagged-badge">Reported</span>}</div>
      <p className="seller-review-text">{r.review_text||'Rating only'}</p><small className="muted">{new Date(r.updated_at).toLocaleString()} · Enquiry-based</small>
      {r.flag_reason&&<div className="review-moderation-reason"><b>Seller concern</b><p>{r.flag_reason}</p></div>}
      {r.moderation_reason&&<div className="review-moderation-reason"><b>Owner moderation reason</b><p>{r.moderation_reason}</p></div>}
     </div>
     <div className="row-actions">
       {!r.hidden_at&&!r.withdrawn_at&&<button type="button" className="btn btn-danger" disabled={saving} onClick={()=>choose(r,'hide')}>Hide review</button>}
       {!!r.hidden_at&&<button type="button" className="btn btn-primary" disabled={saving} onClick={()=>choose(r,'restore')}>Restore</button>}
       {!!r.flagged_at&&<button type="button" className="btn btn-outline" disabled={saving} onClick={()=>choose(r,'dismiss')}>Dismiss report</button>}
     </div>
   </article>):<p className="muted">No reviews match this filter.</p>}
   {Number(data.total)>size&&<div className="seller-review-pagination"><button type="button" className="btn btn-outline" disabled={loading||saving||offset===0} onClick={()=>setOffset(Math.max(0,offset-size))}>Previous</button><span className="muted">Page {Math.floor(offset/size)+1} of {Math.ceil(Number(data.total)/size)}</span><button type="button" className="btn btn-outline" disabled={loading||saving||offset+size>=Number(data.total)} onClick={()=>setOffset(offset+size)}>Next</button></div>}
   {decision&&<Modal title={decision.action==='hide'?'Hide seller review':decision.action==='restore'?'Restore seller review':'Dismiss report'} close={()=>{if(!saving)setDecision(null)}}>
      <p className="muted">{decision.action==='hide'?'This review will stop contributing to the public seller rating.':decision.action==='restore'?'The original review and rating will be visible again unless the reviewer withdrew it.':'The report will be dismissed without editing the original review.'}</p>
      <form className="form" onSubmit={moderate}><label>Reason (required)<textarea value={reason} onChange={e=>setReason(e.target.value)} rows="4" minLength={5} maxLength={500} required/></label>{error&&<p role="alert" className="report-error">{error}</p>}<div className="row-actions"><button type="button" className="btn btn-outline" disabled={saving} onClick={()=>setDecision(null)}>Cancel</button><button type="submit" className={decision.action==='hide'?'btn btn-danger':'btn btn-primary'} disabled={saving||reason.trim().length<5}>{saving?'Saving…':'Confirm action'}</button></div></form>
   </Modal>}
 </div>
}


function MySubmittedSellerReviews({tell}){
 const [rows,setRows]=useState([]),[total,setTotal]=useState(0),[offset,setOffset]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(null);
 const seq=useRef(0),size=10;
 async function load(){
   const current=++seq.current;setLoading(true);setError('');
   try{
     const {data,error:e}=await supabase.rpc('zh_my_seller_reviews',{p_offset:offset,p_limit:size});
     if(e)throw e;
     if(seq.current===current){setRows(data?.rows||[]);setTotal(Number(data?.total)||0)}
   }catch(e){if(seq.current===current)setError(e.message||'Could not load your reviews.')}
   finally{if(seq.current===current)setLoading(false)}
 }
 useEffect(()=>{load();return()=>{seq.current++}},[offset]);
 async function withdraw(row){
   if(busy||!window.confirm('Withdraw this review and remove it from the public rating?'))return;
   setBusy(row.id);setError('');
   try{
     const {error:e}=await supabase.rpc('zh_withdraw_seller_review',{p_seller_id:row.seller_id});
     if(e)throw e;
     tell?.('Your review has been withdrawn.');await load();
   }catch(e){setError(e.message||'Could not withdraw review.')}
   finally{setBusy(null)}
 }
 return <div className="panel my-submitted-reviews"><div className="section-head"><div><h3>My submitted seller reviews</h3><p className="muted">Manage reviews you have left for other sellers.</p></div><button type="button" className="btn btn-outline" onClick={load} disabled={loading||!!busy}>Refresh</button></div>
   {error&&<p role="alert" className="report-error">{error}</p>}
   {loading?<p className="muted">Loading your reviews…</p>:rows.length?rows.map(r=><article key={r.id} className="owner-review-row">
     <div className="owner-review-main"><b>{r.seller_name}</b><div className="seller-review-row-top"><SellerRatingStars rating={r.rating}/><b>{r.rating}/5</b><span className="paynow-state">{r.withdrawn_at?'Withdrawn':r.hidden_at?'Hidden by owner':'Submitted'}</span></div>
      {r.review_text&&<p className="seller-review-text">{r.review_text}</p>}{r.moderation_reason&&<p className="muted">Moderation: {r.moderation_reason}</p>}
      <small className="muted">{new Date(r.updated_at).toLocaleDateString()}</small>
     </div>
     {!r.withdrawn_at&&<button type="button" className="btn btn-outline" disabled={!!busy} onClick={()=>withdraw(r)}>{busy===r.id?'Withdrawing…':'Withdraw review'}</button>}
   </article>):<p className="muted">You have not submitted any seller reviews yet.</p>}
   {total>size&&<div className="seller-review-pagination"><button type="button" className="btn btn-outline" disabled={offset===0||loading||!!busy} onClick={()=>setOffset(Math.max(0,offset-size))}>Previous</button><span className="muted">Page {Math.floor(offset/size)+1} of {Math.ceil(total/size)}</span><button type="button" className="btn btn-outline" disabled={offset+size>=total||loading||!!busy} onClick={()=>setOffset(offset+size)}>Next</button></div>}
 </div>
}
