import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Heart, Laptop, MapPin, ShieldCheck, Shirt, ShoppingBag, Sparkles, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { CATEGORIES, HOSTEL_GROUPS } from '../constants';
import { DEMO_PRODUCTS } from '../data/demoContent';
import { requestJson } from '../lib/api';
import { ProductImage, StatusPill } from '../components/Ui';

const ALL_HOSTELS = ['All Origins', ...Object.values(HOSTEL_GROUPS).flat()];
const COLLECTIONS = [
  { category: 'Books', label: 'Study reset', description: 'Notes, calculators, books, and project gear', icon: BookOpen },
  { category: 'Electronics', label: 'Tech on campus', description: 'Devices that still have a lot left to give', icon: Laptop },
  { category: 'Apparel', label: 'Wear it again', description: 'Good clothes with a second campus life', icon: Shirt },
  { category: 'Miscellaneous', label: 'Useful nearby', description: 'Everyday essentials without the delivery wait', icon: Sparkles }
];

const productHref = (id, demoSuffix) => `/product/${id}${demoSuffix}`;

const CatalogCard = ({ product, index, demoSuffix, saved, onToggleSaved, onQuickView }) => {
  const [activeImage, setActiveImage] = useState(0);
  const images = product.images?.filter(Boolean).length ? product.images.filter(Boolean) : [''];
  const imageIndex = Math.min(activeImage, images.length - 1);

  const addToBag = (event) => {
    event.preventDefault();
    const token = localStorage.getItem('trms_token');
    const demo = new URLSearchParams(window.location.search).get('demo') === '1';
    if (!token && !demo) { toast.error('Sign in to save items to your bag.'); return; }
    const cart = JSON.parse(localStorage.getItem('outfit_cart') || '[]');
    if (cart.some((item) => item._id === product._id)) { toast.success('This listing is already in your bag.'); return; }
    cart.push(product);
    localStorage.setItem('outfit_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cartUpdated'));
    toast.success(`${product.title} added to Bag`);
  };

  return <motion.article initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: Math.min(index * 0.035, 0.3) }} className="catalog-card group relative">
    <div className="relative aspect-[4/5] overflow-hidden rounded-[1.45rem] bg-theme/8" onMouseEnter={() => images.length > 1 && setActiveImage(1)} onMouseLeave={() => setActiveImage(0)}>
      <Link to={productHref(product._id, demoSuffix)} className="absolute inset-0 block" aria-label={`View ${product.title}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${product._id}-${imageIndex}`} initial={{ opacity: 0, scale: 1.035 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.985 }} transition={{ duration: 0.38, ease: 'easeOut' }} className="absolute inset-0"><ProductImage src={images[imageIndex]} alt={product.title} title={product.title} className="h-full w-full" /></motion.div>
        </AnimatePresence>
      </Link>
      <div className="absolute left-3 top-3 flex items-center gap-2">{product.isVerifiedProduct && <StatusPill tone="good">Verified</StatusPill>}</div>
      <button type="button" onClick={() => onToggleSaved(product._id)} aria-label={saved ? 'Remove from saved listings' : 'Save listing'} className={`absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border backdrop-blur-md transition ${saved ? 'border-rose-400/40 bg-rose-400/90 text-white' : 'border-white/35 bg-black/20 text-white hover:bg-white hover:text-black'}`}><Heart size={16} fill={saved ? 'currentColor' : 'none'} /></button>
      <div className="absolute bottom-3 left-3 right-3 flex translate-y-2 items-center justify-between opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <span className="rounded-full bg-black/55 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-md">{product.condition?.replace('_', ' ') || 'Good condition'}</span>
        <div className="flex gap-2"><button onClick={(event) => { event.preventDefault(); onQuickView(product); }} className="rounded-full bg-black/55 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-md">View</button><button onClick={addToBag} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-black shadow-lg"><ShoppingBag size={14} /> Add</button></div>
      </div>
      {images.length > 1 && <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">{images.map((_, imageNumber) => <button key={imageNumber} aria-label={`Show photo ${imageNumber + 1}`} onClick={(event) => { event.preventDefault(); setActiveImage(imageNumber); }} className={`h-1.5 rounded-full transition-all ${imageIndex === imageNumber ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white'}`} />)}</div>}
    </div>
    <div className="px-1 pb-1 pt-4"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="mb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-theme/45">{product.category}</p><Link to={productHref(product._id, demoSuffix)} className="block"><h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.12] tracking-[-0.03em] transition group-hover:text-accent">{product.title}</h3></Link></div><span className="shrink-0 text-base font-semibold tracking-[-0.04em]">Rs. {Number(product.price || 0).toLocaleString()}</span></div><div className="mt-3 flex items-center justify-between text-[11px] text-theme/50"><span className="inline-flex items-center gap-1"><MapPin size={12} />{product.campusLocation}</span><span>{product.seller?.trustScore ? `${product.seller.trustScore} trust` : 'Campus listed'}</span></div></div>
  </motion.article>;
};

const QuickView = ({ product, demoSuffix, onClose }) => {
  const [imageIndex, setImageIndex] = useState(0);
  const images = product.images?.filter(Boolean).length ? product.images.filter(Boolean) : [''];
  const addToBag = () => {
    const token = localStorage.getItem('trms_token');
    const demo = new URLSearchParams(window.location.search).get('demo') === '1';
    if (!token && !demo) { toast.error('Sign in to save items to your bag.'); return; }
    const cart = JSON.parse(localStorage.getItem('outfit_cart') || '[]');
    if (cart.some((item) => item._id === product._id)) { toast.success('This listing is already in your bag.'); return; }
    localStorage.setItem('outfit_cart', JSON.stringify([...cart, product]));
    window.dispatchEvent(new Event('cartUpdated'));
    toast.success(`${product.title} added to Bag`);
  };

  useEffect(() => { const onKey = (event) => event.key === 'Escape' && onClose(); window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onClose]);
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-end bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:justify-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Quick view for ${product.title}`}><button onClick={onClose} aria-label="Close quick view" className="absolute inset-0" /><motion.section initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', damping: 28, stiffness: 260 }} className="quick-view relative grid max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-t-[2rem] bg-bg text-theme sm:grid-cols-2 sm:overflow-hidden sm:rounded-[2rem]"><div className="relative min-h-[22rem] bg-theme/8 sm:min-h-0"><AnimatePresence mode="wait" initial={false}><motion.div key={imageIndex} initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.3 }} className="absolute inset-0"><ProductImage src={images[imageIndex]} alt={product.title} title={product.title} className="h-full w-full" /></motion.div></AnimatePresence>{images.length > 1 && <><button onClick={() => setImageIndex((current) => (current - 1 + images.length) % images.length)} aria-label="Previous photo" className="absolute left-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white backdrop-blur"><ChevronLeft size={18} /></button><button onClick={() => setImageIndex((current) => (current + 1) % images.length)} aria-label="Next photo" className="absolute right-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white backdrop-blur"><ChevronRight size={18} /></button></>}<div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">{images.map((_, index) => <button key={index} onClick={() => setImageIndex(index)} aria-label={`View photo ${index + 1}`} className={`h-1.5 rounded-full ${index === imageIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/60'}`} />)}</div></div><div className="flex flex-col p-6 sm:p-8"><button onClick={onClose} aria-label="Close quick view" className="ml-auto grid h-9 w-9 place-items-center rounded-full border border-theme/15 text-theme/60 transition hover:bg-theme hover:text-bg"><X size={17} /></button><div className="mt-8"><div className="flex flex-wrap gap-2"><StatusPill tone="neutral">{product.category}</StatusPill>{product.isVerifiedProduct && <StatusPill tone="good">Verified</StatusPill>}</div><h2 className="mt-4 text-3xl font-semibold leading-[0.94] tracking-[-0.06em]">{product.title}</h2><p className="mt-4 text-2xl font-semibold">Rs. {Number(product.price || 0).toLocaleString()}</p><p className="mt-4 line-clamp-3 text-sm leading-relaxed text-theme/60">{product.description}</p></div><div className="mt-7 grid grid-cols-2 gap-3 border-y border-theme/10 py-5 text-xs"><div><p className="text-[9px] font-bold uppercase tracking-[0.16em] text-theme/40">Pickup</p><p className="mt-1 inline-flex items-center gap-1 font-semibold"><MapPin size={13} />{product.campusLocation}</p></div><div><p className="text-[9px] font-bold uppercase tracking-[0.16em] text-theme/40">Seller trust</p><p className="mt-1 font-semibold">{product.seller?.trustScore ?? '—'}/100</p></div></div><div className="mt-auto grid gap-3 pt-7 sm:grid-cols-2"><button onClick={addToBag} className="button-secondary justify-center"><ShoppingBag size={15} />Add to bag</button><Link onClick={onClose} to={productHref(product._id, demoSuffix)} className="button-primary justify-center">Full details <ArrowRight size={15} /></Link></div></div></motion.section></motion.div>;
};

const TourOverlay = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const steps = [
    { title: 'Welcome to the marketplace.', text: 'A curated marketplace for verified campus trading. Fast, direct, and intentional.' },
    { title: 'The Trust Layer.', text: 'Every listing carries trust signals so buyers can move with more confidence.' },
    { title: 'Secure Channels.', text: 'Start a private chat with the seller directly from the product page.' }
  ];

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-bg/95 backdrop-blur-xl text-theme px-6"
    >
      <div className="max-w-lg text-center">
        <p className="text-[9px] tracking-[0.5em] uppercase opacity-40 mb-8">Phase {step + 1} of 3</p>
        <h2 className="text-4xl md:text-5xl font-serif font-light mb-5">{steps[step].title}</h2>
        <p className="text-xs uppercase tracking-widest leading-loose opacity-60 mb-12">{steps[step].text}</p>

        <button
          onClick={() => {
            if (step < steps.length - 1) {
              setStep(step + 1);
            } else {
              onComplete();
            }
          }}
          className="px-12 py-4 border border-theme text-[9px] tracking-[0.4em] uppercase hover:bg-theme hover:text-bg transition-colors"
        >
          {step < steps.length - 1 ? 'Acknowledge' : 'Start Browsing'}
        </button>
      </div>
    </motion.div>
  );
};

const MarketFeed = () => {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [activeLocation, setActiveLocation] = useState('All Origins');
  const [activeCategory, setActiveCategory] = useState('All Listings');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [savedListings, setSavedListings] = useState(() => {
    try { return JSON.parse(localStorage.getItem('saved_listings') || '[]'); } catch { return []; }
  });
  const dropdownRef = useRef(null);
  const sortRef = useRef(null);
  const { alerts } = useSocket();
  const demoSuffix = new URLSearchParams(window.location.search).get('demo') === '1' ? '?demo=1' : '';

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setIsDropdownOpen(false);
      if (sortRef.current && !sortRef.current.contains(e.target)) setIsSortOpen(false);
    };

    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      setFeedError('');
      const isDemoMode = new URLSearchParams(window.location.search).get('demo') === '1';
      if (isDemoMode) {
        setProducts(DEMO_PRODUCTS);
        setIsLoading(false);
        return;
      }
      try {
        const token = localStorage.getItem('trms_token');

        if (!localStorage.getItem('market_tour_seen') && token) {
          setShowTour(true);
        }

        const params = new URLSearchParams();
        if (activeCategory !== 'All Listings') params.append('category', activeCategory);
        if (activeLocation !== 'All Origins') params.append('location', activeLocation);

        const { response: res, data } = await requestJson(`/api/products?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.ok && Array.isArray(data)) setProducts(data);
        else {
          setProducts([]);
          setFeedError(data.msg || 'Listings could not be loaded.');
        }
      } catch (err) {
        console.error('Failed to fetch feed:', err);
        setProducts([]);
        setFeedError(err.message || 'The marketplace is temporarily unavailable.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, [activeLocation, activeCategory]);

  const completeTour = () => {
    localStorage.setItem('market_tour_seen', 'true');
    setShowTour(false);
  };

  const toggleSaved = (id) => {
    setSavedListings((current) => {
      const next = current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id];
      localStorage.setItem('saved_listings', JSON.stringify(next));
      toast.success(current.includes(id) ? 'Removed from saved listings.' : 'Saved for later.');
      return next;
    });
  };

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let next = [...products];

    if (q) {
      next = next.filter((product) =>
        [product.title, product.category, product.description, product.campusLocation]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }

    next.sort((a, b) => {
      if (sortBy === 'price-asc') return Number(a.price || 0) - Number(b.price || 0);
      if (sortBy === 'price-desc') return Number(b.price || 0) - Number(a.price || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return next;
  }, [products, searchQuery, sortBy]);

  const featuredProduct = visibleProducts[0] || products[0];

  return (
    <div className="w-full min-h-screen pb-32 transition-colors duration-500 font-sans bg-transparent">
      <div className="w-full border-b border-theme/15 bg-bg/35 pt-28 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-theme/55 sm:px-8">
          <div className="flex items-center gap-2"><ShieldCheck size={14} className="text-accent" /> Verified LPU members only</div>
          <div className="hidden h-3 w-px bg-theme/20 sm:block" />
          <span>On-campus handovers, no delivery wait</span>
          <Link to={`/requests${demoSuffix}`} className="text-theme transition hover:text-accent">Post a request <ArrowRight className="ml-1 inline" size={12} /></Link>
        </div>
      </div>

      <header className="storefront-hero relative overflow-hidden px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-16">
        <div className="storefront-orb storefront-orb-one" /><div className="storefront-orb storefront-orb-two" />
        <div className="relative z-10 mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:items-end">
          <div className="max-w-2xl lg:pb-6"><p className="mb-5 text-[10px] font-bold uppercase tracking-[0.32em] text-accent">The LPU circular marketplace</p><h1 className="max-w-xl text-5xl font-semibold leading-[0.86] tracking-[-0.08em] sm:text-7xl">Find it<br />before you<br /><span className="text-theme/45">buy new.</span></h1><p className="mt-7 max-w-md text-base leading-relaxed text-theme/60">Useful things from people around you, verified for campus life. Browse slowly, buy locally, and keep good stuff moving.</p><div className="mt-8 flex flex-wrap gap-3"><button onClick={() => document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' })} className="rounded-full bg-theme px-6 py-3 text-xs font-bold text-bg transition hover:opacity-85">Explore the catalogue <ArrowRight className="ml-1 inline" size={14} /></button><Link to={`/requests${demoSuffix}`} className="rounded-full border border-theme/20 px-6 py-3 text-xs font-semibold transition hover:bg-theme/8">Looking for something?</Link></div></div>
          <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">{featuredProduct ? <Link to={productHref(featuredProduct._id, demoSuffix)} className="featured-listing group block"><div className="absolute -left-7 top-10 hidden rounded-full border border-theme/15 bg-bg/80 px-4 py-2 text-[9px] font-bold uppercase tracking-[0.18em] backdrop-blur sm:block">Just listed</div><div className="relative aspect-[4/5] overflow-hidden rounded-[2.25rem] border border-white/30 bg-theme/10"><ProductImage src={featuredProduct.images?.[0]} alt={featuredProduct.title} title={featuredProduct.title} className="h-full w-full transition duration-700 group-hover:scale-105" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent px-6 pb-6 pt-20 text-white"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/65">Featured near {featuredProduct.campusLocation}</p><div className="mt-2 flex items-end justify-between gap-4"><h2 className="max-w-[70%] text-2xl font-semibold leading-[0.95] tracking-[-0.05em]">{featuredProduct.title}</h2><span className="text-lg font-semibold">Rs. {Number(featuredProduct.price || 0).toLocaleString()}</span></div></div></div></Link> : <div className="flex aspect-[4/5] flex-col justify-end rounded-[2.25rem] border border-theme/15 bg-[linear-gradient(145deg,rgb(var(--accent-color)/0.22),rgb(var(--text-color)/0.08))] p-7 shadow-2xl"><Sparkles className="mb-auto text-accent" size={28} /><p className="text-[10px] font-bold uppercase tracking-[0.22em] text-theme/55">Ready when you are</p><h2 className="mt-3 text-4xl font-semibold leading-[0.9] tracking-[-0.07em]">Good finds<br />start nearby.</h2><p className="mt-4 max-w-xs text-sm leading-relaxed text-theme/60">Connect the marketplace service to see current listings, or use the complete demo catalogue right now.</p><Link to="/?demo=1" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-theme px-4 py-2 text-xs font-bold text-bg">Open demo <ArrowRight size={14} /></Link></div>}</div>
        </div>
        <div className="relative z-10 mx-auto mt-12 grid max-w-7xl grid-cols-3 border-t border-theme/12 pt-5 sm:max-w-7xl"><div><p className="text-2xl font-semibold">{isLoading ? '—' : products.length}</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-theme/45">Live listings</p></div><div><p className="text-2xl font-semibold">{CATEGORIES.length - 1}</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-theme/45">Ways to browse</p></div><div><p className="text-2xl font-semibold">LPU</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-theme/45">Campus only</p></div></div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8"><div className="mb-6 flex items-end justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.24em] text-theme/45">Start somewhere useful</p><h2 className="mt-2 text-2xl font-semibold tracking-[-0.05em]">Browse by campus life.</h2></div><button onClick={() => setActiveCategory('All Listings')} className="hidden text-xs font-semibold text-theme/55 hover:text-theme sm:block">See everything</button></div><div className="collection-rail grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{COLLECTIONS.map(({ category, label, description, icon: Icon }, index) => <button key={category} onClick={() => { setActiveCategory(category); document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className={`collection-tile collection-tile-${index} group rounded-[1.6rem] p-5 text-left text-white`}><div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur"><Icon size={18} /></span><ArrowRight size={18} className="transition group-hover:translate-x-1" /></div><h2 className="mt-16 text-xl font-semibold normal-case tracking-[-0.04em]">{label}</h2><p className="mt-2 max-w-[13rem] text-xs leading-relaxed text-white/70">{description}</p></button>)}</div></section>

      <section className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-5 pb-5 sm:px-8"><span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-theme/40">Popular on campus</span>{['calculator', 'hostel', 'notes', 'headphones', 'hoodie'].map((term) => <button key={term} onClick={() => setSearchQuery(term)} className="rounded-full border border-theme/12 px-3 py-1.5 text-xs text-theme/65 transition hover:border-accent/40 hover:text-theme">{term}</button>)}</section>

      <div id="catalogue" className="catalogue-anchor" />
      <div className="glass-panel sticky top-[88px] z-40 border-x-0 border-t-0 rounded-none px-4 sm:px-8 py-5 transition-colors duration-500">
        <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <div className="flex gap-4 overflow-x-auto scrollbar-hide font-bold text-[14px]">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`uppercase whitespace-nowrap transition-colors ${
                  activeCategory === cat ? 'text-theme' : 'text-theme/40 hover:text-theme/70'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search listings"
              className="glass-control w-full sm:w-64 rounded-full px-5 py-3 text-sm outline-none transition-colors"
            />
            <div className="relative" ref={sortRef}>
              <button type="button" onClick={() => setIsSortOpen((open) => !open)} aria-haspopup="listbox" aria-expanded={isSortOpen} className="glass-control flex w-full items-center justify-between gap-8 rounded-full px-5 py-3 text-left text-sm outline-none transition-colors sm:w-56">
                <span>{sortBy === 'newest' ? 'Newest' : sortBy === 'price-asc' ? 'Price: Low to High' : 'Price: High to Low'}</span>
                <span className={`text-xs transition-transform ${isSortOpen ? 'rotate-180' : ''}`}>⌄</span>
              </button>
              <AnimatePresence>
                {isSortOpen && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="glass-panel absolute right-0 top-full z-50 mt-2 w-full overflow-hidden rounded-2xl p-1 sm:w-56" role="listbox">
                  {[['newest', 'Newest'], ['price-asc', 'Price: Low to High'], ['price-desc', 'Price: High to Low']].map(([value, label]) => <button type="button" role="option" aria-selected={sortBy === value} key={value} onClick={() => { setSortBy(value); setIsSortOpen(false); }} className={`w-full rounded-xl px-4 py-3 text-left text-sm transition ${sortBy === value ? 'bg-theme text-bg' : 'text-theme/75 hover:bg-theme/10 hover:text-theme'}`}>{label}</button>)}
                </motion.div>}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-5">
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-2 text-[14px] font-bold text-theme uppercase hover:opacity-70 transition-opacity"
            >
              <span className="text-theme/40 text-xs">Origin:</span>
              {activeLocation}
              <span className={`text-[10px] transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}>v</span>
            </button>

            <AnimatePresence>
              {isDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="glass-panel absolute left-0 sm:left-auto sm:right-0 top-full mt-4 w-56 max-h-96 overflow-y-auto border-[2px] border-theme/20 z-50 flex flex-col rounded-2xl"
                >
                  {ALL_HOSTELS.map((loc) => (
                    <button
                      key={loc}
                      onClick={() => {
                        setActiveLocation(loc);
                        setIsDropdownOpen(false);
                      }}
                      className={`px-6 py-4 text-left text-xs tracking-widest uppercase transition-colors ${
                        activeLocation === loc ? 'bg-theme text-bg' : 'text-theme hover:bg-theme/5'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="text-[9px] tracking-[0.35em] uppercase text-theme/35">
            {visibleProducts.length} results <span className="px-1 text-theme/20">|</span> {alerts?.length || 0} live signals
          </div>
        </div>
      </div>

      <div className="w-full">
        {isLoading ? (
          <div className="h-96 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-theme border-t-transparent rounded-full animate-spin" />
          </div>
        ) : feedError ? (
          <div className="mx-auto my-10 max-w-3xl px-5"><div role="alert" className="glass-panel rounded-3xl border border-amber-500/30 p-8 text-center sm:p-12"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">Marketplace connection issue</p><h3 className="mt-3 text-2xl font-semibold">We couldn’t load live listings.</h3><p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-theme/60">{feedError} Preview Mode has sample listings, but this page will not mix sample data into live results.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><button onClick={() => window.location.reload()} className="button-primary">Try again</button><Link to="/?demo=1" className="button-secondary">Open sample marketplace</Link></div></div></div>
        ) : visibleProducts.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center text-theme px-8 text-center">
            <div className="w-16 h-16 border-2 border-theme rounded-full flex items-center justify-center mb-6">
              <span className="text-2xl">!</span>
            </div>
            <h3 className="text-xl font-bold mb-2">No listings match those filters</h3>
            <p className="text-sm text-theme/70 max-w-md">
              We couldn't locate anything matching your current filters. Try a different keyword or clear the active category.
            </p>
          </div>
        ) : (
          <div className="catalog-grid mx-auto grid max-w-7xl grid-cols-1 gap-x-5 gap-y-10 px-5 py-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            {visibleProducts.map((product, idx) => <CatalogCard key={product._id} product={product} index={idx} demoSuffix={demoSuffix} saved={savedListings.includes(product._id)} onToggleSaved={toggleSaved} onQuickView={setQuickViewProduct} />)}
          </div>
        )}
      </div>

      <section className="mx-auto mt-8 grid max-w-7xl gap-4 px-5 sm:grid-cols-3 sm:px-8"><div className="glass-panel rounded-2xl p-5"><ShieldCheck size={18} className="text-accent" /><h2 className="mt-4 text-base font-semibold normal-case">Verified before visible</h2><p className="mt-2 text-sm leading-relaxed text-theme/55">Listings are reviewed before they appear in the live feed.</p></div><div className="glass-panel rounded-2xl p-5"><span className="text-xl">01</span><h2 className="mt-4 text-base font-semibold normal-case">Keep pickup clear</h2><p className="mt-2 text-sm leading-relaxed text-theme/55">Orders use a shared handover code so both people confirm the exchange.</p></div><div className="glass-panel rounded-2xl p-5"><span className="text-xl">02</span><h2 className="mt-4 text-base font-semibold normal-case">Get help early</h2><p className="mt-2 text-sm leading-relaxed text-theme/55">Report a concern or request mediation when a conversation needs campus support.</p></div></section>

      <AnimatePresence>{quickViewProduct && <QuickView product={quickViewProduct} demoSuffix={demoSuffix} onClose={() => setQuickViewProduct(null)} />}</AnimatePresence>
      {showTour && <TourOverlay onComplete={completeTour} />}
    </div>
  );
};

export default MarketFeed;
