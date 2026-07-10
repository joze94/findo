"use client";

import React, { useState, useEffect } from "react";
import { Heart, MessageCircle, MapPin, Calendar, Lock, Unlock, Star, Users, Shield, CreditCard } from "lucide-react";

interface User {
  id: number;
  name: string;
  email: string;
  gender: string;
  age: number;
  lookingFor: string;
  bio: string;
  location: string;
  profilePhoto: string;
  isPremium: boolean;
}

interface Like {
  id: number;
  fromUserId: number;
  toUserId: number;
}

const ACCESS_FEE = 29;

export default function FindoDating() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profiles, setProfiles] = useState<User[]>([]);
  const [filteredProfiles, setFilteredProfiles] = useState<User[]>([]);
  const [myLikes, setMyLikes] = useState<Like[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"browse" | "matches" | "messages">("browse");

  // Filters
  const [lookingForFilter, setLookingForFilter] = useState<string>("");
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(55);
  const [locationFilter, setLocationFilter] = useState("");

  // Modals
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<User | null>(null);
  const [chatPartner, setChatPartner] = useState<User | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<any[]>([]);

  // Auth forms
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signupData, setSignupData] = useState({
    name: "", email: "", password: "", gender: "female", age: 25, lookingFor: "men", bio: "", location: "",
  });
  const [authError, setAuthError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Load current user from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem("findoUser");
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setCurrentUser(parsed);
    }
  }, []);

  // Seed database on first visit
  useEffect(() => {
    const seedIfNeeded = async () => {
      try {
        const res = await fetch("/api/seed");
        const data = await res.json();
        if (data.count === 0) {
          await fetch("/api/seed", { method: "POST" });
        }
      } catch (e) {}
    };
    seedIfNeeded();
  }, []);

  // Fetch profiles
  const fetchProfiles = async () => {
    const params = new URLSearchParams();
    if (lookingForFilter) params.append("lookingFor", lookingForFilter);
    params.append("minAge", minAge.toString());
    params.append("maxAge", maxAge.toString());
    if (locationFilter) params.append("location", locationFilter);

    const res = await fetch(`/api/profiles?${params.toString()}`);
    const data = await res.json();
    const allProfiles = data.profiles || [];
    
    // Exclude current user from results
    const filtered = currentUser 
      ? allProfiles.filter((p: User) => p.id !== currentUser.id) 
      : allProfiles;
    
    setProfiles(allProfiles);
    setFilteredProfiles(filtered);
  };

  useEffect(() => {
    fetchProfiles();
  }, [lookingForFilter, minAge, maxAge, locationFilter, currentUser]);

  // Fetch likes
  const fetchLikes = async () => {
    if (!currentUser) return;
    const res = await fetch(`/api/like?userId=${currentUser.id}`);
    const data = await res.json();
    setMyLikes(data.likes || []);
  };

  useEffect(() => {
    fetchLikes();
  }, [currentUser]);

  // Handle login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAuthError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();

      if (data.success) {
        setCurrentUser(data.user);
        localStorage.setItem("findoUser", JSON.stringify(data.user));
        setShowLogin(false);
        setLoginEmail("");
        setLoginPassword("");
        // Refresh profiles
        fetchProfiles();
      } else {
        setAuthError(data.error || "Login failed");
      }
    } catch (err) {
      setAuthError("Login failed. Please try again.");
    }
    setIsLoading(false);
  };

  // Handle signup
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAuthError("");

    if (signupData.bio.length < 15) {
      setAuthError("Please write a slightly longer bio.");
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupData),
      });
      const data = await res.json();

      if (data.success) {
        setCurrentUser(data.user);
        localStorage.setItem("findoUser", JSON.stringify(data.user));
        setShowSignup(false);
        // Reset form
        setSignupData({ name: "", email: "", password: "", gender: "female", age: 25, lookingFor: "men", bio: "", location: "" });
        fetchProfiles();
      } else {
        setAuthError(data.error || "Signup failed");
      }
    } catch (err) {
      setAuthError("Failed to create account. Try again.");
    }
    setIsLoading(false);
  };

  // Handle logout
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("findoUser");
    setActiveTab("browse");
    setFilteredProfiles(profiles.filter(p => p.id !== currentUser?.id));
  };

  // Open profile modal
  const openProfile = (profile: User) => {
    setSelectedProfile(profile);
    setShowProfile(true);
  };

  // Unlock full access (Pay)
  const unlockFullAccess = async () => {
    if (!currentUser || !selectedProfile) return;

    setPaymentLoading(true);
    try {
      const res = await fetch("/api/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser.id }),
      });
      const data = await res.json();

      if (data.success) {
        const updatedUser = { ...currentUser, isPremium: true };
        setCurrentUser(updatedUser);
        localStorage.setItem("findoUser", JSON.stringify(updatedUser));
        
        // Close payment modal
        setShowPayment(false);
        
        // Refresh profile view with premium unlocked
        setSelectedProfile({ ...selectedProfile });
        
        // Show success
        alert("🎉 Congratulations! You now have full access to all profiles on Findo.");
      }
    } catch (err) {
      alert("Payment failed. Please try again.");
    }
    setPaymentLoading(false);
  };

  // Like a profile
  const likeProfile = async (profileId: number) => {
    if (!currentUser) {
      setShowLogin(true);
      return;
    }

    const res = await fetch("/api/like", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fromUserId: currentUser.id, toUserId: profileId }),
    });

    if (res.ok) {
      await fetchLikes();
      // Show a nice toast
      const profile = profiles.find(p => p.id === profileId);
      if (profile) {
        alert(`❤️ You liked ${profile.name}! Check Matches tab to see who you connected with.`);
      }
    }
  };

  // Start messaging
  const startChat = async (profile: User) => {
    if (!currentUser) {
      setShowLogin(true);
      return;
    }

    if (!currentUser.isPremium) {
      setSelectedProfile(profile);
      setShowPayment(true);
      return;
    }

    setChatPartner(profile);
    setShowMessages(true);
    setShowProfile(false);

    // Load existing messages
    try {
      const res = await fetch(`/api/messages?fromUserId=${currentUser.id}&toUserId=${profile.id}`);
      const data = await res.json();
      const formatted = (data.messages || []).map((m: any) => ({
        id: m.id,
        from: m.fromUserId === currentUser.id ? currentUser.name : profile.name,
        to: m.fromUserId === currentUser.id ? profile.name : currentUser.name,
        content: m.content,
        time: new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }));
      setChatHistory(formatted);
    } catch (e) {
      setChatHistory([]);
    }
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || !chatPartner || !currentUser) return;

    const content = chatInput.trim();
    setChatInput("");

    // Optimistic UI
    const tempMsg = {
      id: Date.now(),
      from: currentUser.name,
      to: chatPartner.name,
      content,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatHistory([...chatHistory, tempMsg]);

    try {
      await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromUserId: currentUser.id,
          toUserId: chatPartner.id,
          content,
        }),
      });
    } catch (e) {}

    // Simulate friendly reply
    setTimeout(async () => {
      const replies = [
        "Hey! Thanks for reaching out 😊",
        "That sounds really nice! Tell me more.",
        "I love that too. What else are you into?",
        "Haha same here. When are you free?",
        "Wow, we have so much in common!",
      ];
      const replyText = replies[Math.floor(Math.random() * replies.length)];

      try {
        const res = await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fromUserId: chatPartner.id,
            toUserId: currentUser.id,
            content: replyText,
          }),
        });
        const saved = await res.json();
        
        const reply = {
          id: saved.message?.id || Date.now(),
          from: chatPartner.name,
          to: currentUser.name,
          content: replyText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setChatHistory(prev => [...prev, reply]);
      } catch (e) {
        const reply = {
          id: Date.now() + 1,
          from: chatPartner.name,
          to: currentUser.name,
          content: replyText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setChatHistory(prev => [...prev, reply]);
      }
    }, 1250);
  };

  // Get matches (mutual likes)
  const getMatches = () => {
    if (!currentUser) return [];
    // For demo: show people you liked
    return profiles.filter(p => 
      myLikes.some(l => l.toUserId === p.id)
    );
  };

  const matches = getMatches();
  const hasLiked = (profileId: number) => myLikes.some(l => l.toUserId === profileId);

  const isPremium = currentUser?.isPremium ?? false;

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="findo-gradient w-9 h-9 rounded-xl flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-2xl tracking-tighter">findo</div>
              <div className="text-[10px] text-zinc-500 -mt-1">meet your person</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {currentUser ? (
              <>
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-zinc-900 rounded-full text-sm">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                  <span className="text-zinc-400">Hi, {currentUser.name.split(" ")[0]}</span>
                </div>
                {currentUser.isPremium && (
                  <div className="premium-badge px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                    <Star className="w-3.5 h-3.5" /> PREMIUM
                  </div>
                )}
                <button
                  onClick={handleLogout}
                  className="text-sm text-zinc-400 hover:text-white px-4 py-2 transition"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogin(true)}
                  className="px-5 py-2 text-sm font-medium text-white hover:bg-zinc-900 rounded-full transition"
                >
                  Log in
                </button>
                <button
                  onClick={() => setShowSignup(true)}
                  className="px-5 py-2 text-sm font-semibold bg-white text-zinc-950 rounded-full hover:bg-zinc-200 transition"
                >
                  Join Free
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* HERO / LANDING (shown when not logged in or always top) */}
      {!currentUser && (
        <div className="relative pt-16 pb-12 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-zinc-900 text-xs tracking-[2px] mb-6 border border-zinc-800">
              TRUSTED BY 42K+ SINGLES
            </div>
            <h1 className="text-7xl font-semibold tracking-tighter leading-none mb-6">
              Meet someone<br />who actually <span className="text-rose-500">gets</span> you.
            </h1>
            <p className="max-w-md mx-auto text-xl text-zinc-400 mb-9">
              Findo is a premium dating platform for people seeking meaningful relationships. 
              Pay once. Connect forever.
            </p>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => setShowSignup(true)}
                className="findo-gradient px-10 py-4 text-lg font-semibold rounded-2xl hover:opacity-90 active:scale-[0.985] transition flex items-center gap-2"
              >
                Get started for free <Users className="w-5 h-5" />
              </button>
              <button
                onClick={() => document.getElementById("browse")?.scrollIntoView({ behavior: "smooth" })}
                className="px-8 py-4 text-lg font-medium border border-zinc-700 hover:bg-zinc-900 rounded-2xl transition"
              >
                Browse singles
              </button>
            </div>
            <div className="mt-8 flex items-center justify-center gap-8 text-sm text-zinc-500">
              <div className="flex items-center gap-1.5"><Shield className="w-4 h-4" /> Verified profiles</div>
              <div>One-time fee: ${ACCESS_FEE}</div>
              <div>100% private</div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN APP CONTENT */}
      <div id="browse" className="max-w-7xl mx-auto px-6 pb-20">
        {/* Welcome header for logged-in users */}
        {currentUser && (
          <div className="pt-8 pb-6 flex items-end justify-between">
            <div>
              <div className="uppercase tracking-[3px] text-xs text-zinc-500">WELCOME BACK</div>
              <h1 className="text-5xl font-semibold tracking-tighter">Find your match, {currentUser.name.split(" ")[0]}.</h1>
            </div>
            <div className="text-right text-sm text-zinc-400">
              {isPremium ? "Full access unlocked" : "Limited previews • Unlock for full access"}
            </div>
          </div>
        )}

        {/* TABS - Only show when logged in */}
        {currentUser && (
          <div className="flex gap-1 mb-8 border-b border-zinc-800">
            {[
              { id: "browse", label: "Browse Singles", icon: Users },
              { id: "matches", label: `Matches ${matches.length > 0 ? `(${matches.length})` : ""}`, icon: Heart },
              { id: "messages", label: "Messages", icon: MessageCircle },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-6 py-3 text-sm font-medium flex items-center gap-2 border-b-2 transition ${activeTab === tab.id ? "border-rose-500 text-white" : "border-transparent text-zinc-400 hover:text-zinc-200"}`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* FILTER BAR - always visible on browse */}
        {(activeTab === "browse" || !currentUser) && (
          <div className="glass sticky top-[63px] z-40 border border-zinc-800 rounded-3xl p-5 mb-8 flex flex-wrap gap-4 items-center">
            <div className="font-medium text-sm mr-1 text-zinc-400">I&apos;m looking for</div>
            
            <div className="flex gap-1.5">
              {["", "men", "women"].map((val) => (
                <button
                  key={val}
                  onClick={() => setLookingForFilter(val)}
                  className={`filter-btn px-6 py-1.5 rounded-full text-sm border transition ${lookingForFilter === val ? "active border-rose-500" : "border-zinc-700 hover:border-zinc-500"}`}
                >
                  {val === "" ? "Anyone" : val === "men" ? "Men" : "Women"}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 ml-2">
              <div className="text-sm text-zinc-400">Age</div>
              <input 
                type="range" min="18" max="55" value={minAge} onChange={(e) => setMinAge(parseInt(e.target.value))} 
                className="accent-rose-500 w-20" 
              />
              <span className="font-mono w-6 text-center text-sm tabular-nums">{minAge}</span>
              <span className="text-zinc-600">—</span>
              <input type="range" min="18" max="55" value={maxAge} onChange={(e) => setMaxAge(parseInt(e.target.value))} className="accent-rose-500 w-20" />
              <span className="font-mono w-6 text-center text-sm tabular-nums">{maxAge}</span>
            </div>

            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="City or state..."
              className="ml-auto bg-zinc-900 border border-zinc-700 focus:border-zinc-500 rounded-2xl px-4 py-2 text-sm w-full max-w-[200px] placeholder:text-zinc-500"
            />

            <button onClick={() => { setLookingForFilter(""); setMinAge(18); setMaxAge(55); setLocationFilter(""); }} className="text-xs text-zinc-400 hover:text-white px-4">Reset filters</button>
          </div>
        )}

        {/* BROWSE PROFILES */}
        {(activeTab === "browse" || !currentUser) && (
          <>
            <div className="flex justify-between items-baseline mb-4 px-1">
              <div>
                <div className="font-semibold text-xl">Singles looking for connection</div>
                <div className="text-sm text-zinc-500">{filteredProfiles.length} people available</div>
              </div>
              {!currentUser && (
                <button onClick={() => setShowSignup(true)} className="text-sm font-medium flex items-center gap-1 text-rose-400 hover:text-rose-300">
                  Create free account to connect <Heart className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredProfiles.length > 0 ? (
                filteredProfiles.map((profile) => {
                  const liked = hasLiked(profile.id);
                  const canSeeFull = isPremium || !currentUser;

                  return (
                    <div key={profile.id} className="profile-card bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden group">
                      <div className="relative aspect-[4/3.1] bg-zinc-950 overflow-hidden">
                        <img 
                          src={profile.profilePhoto} 
                          alt={profile.name} 
                          className={`profile-photo w-full h-full ${!canSeeFull ? "blur-xl scale-110" : ""}`} 
                        />
                        {!canSeeFull && (
                          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/60 to-black/80 flex items-center justify-center">
                            <div className="text-center">
                              <Lock className="mx-auto w-7 h-7 mb-2 text-white/90" />
                              <div className="text-xs tracking-widest font-medium">PREMIUM ONLY</div>
                            </div>
                          </div>
                        )}
                        <div className="absolute top-4 right-4">
                          <div className="px-3 py-1 bg-black/70 backdrop-blur text-xs rounded-full flex items-center gap-1">
                            {profile.gender === "female" ? "She" : profile.gender === "male" ? "He" : "They"} • {profile.age}
                          </div>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-semibold text-xl tracking-tight">{profile.name}</div>
                            <div className="flex items-center text-sm text-zinc-400 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 mr-1" /> {profile.location}
                            </div>
                          </div>
                          <button
                            onClick={() => likeProfile(profile.id)}
                            className={`like-btn p-2 rounded-full hover:bg-zinc-800 ${liked ? "liked" : "text-zinc-400 hover:text-white"}`}
                          >
                            <Heart className={`w-5 h-5 ${liked ? "fill-current" : ""}`} />
                          </button>
                        </div>

                        <div className="mt-4 text-sm text-zinc-400 line-clamp-2 leading-snug">{profile.bio}</div>

                        <div className="flex gap-2 mt-5">
                          <button
                            onClick={() => openProfile(profile)}
                            className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-700 rounded-2xl text-sm font-medium transition"
                          >
                            View profile
                          </button>
                          <button
                            onClick={() => startChat(profile)}
                            className="flex-1 py-2.5 bg-white text-zinc-950 hover:bg-zinc-200 font-semibold rounded-2xl text-sm transition flex items-center justify-center gap-1.5"
                          >
                            <MessageCircle className="w-4 h-4" /> Message
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full py-20 text-center text-zinc-500">No matches found. Try adjusting filters.</div>
              )}
            </div>

            {/* Pricing callout */}
            {!isPremium && currentUser && (
              <div className="mt-12 bg-zinc-900 border border-zinc-800 rounded-3xl p-8 flex flex-col md:flex-row items-center gap-6">
                <div className="flex-1">
                  <div className="text-rose-500 font-semibold tracking-widest text-xs">ONE-TIME PAYMENT</div>
                  <div className="text-3xl font-semibold mt-1 tracking-tight">Unlock full access for just ${ACCESS_FEE}</div>
                  <p className="mt-2 text-sm text-zinc-400">See every profile photo clearly. Message anyone. Get lifetime access.</p>
                </div>
                <button 
                  onClick={() => { setSelectedProfile(null); setShowPayment(true); }}
                  className="findo-gradient px-9 py-3.5 rounded-2xl font-semibold whitespace-nowrap flex items-center gap-2"
                >
                  <CreditCard className="w-4 h-4" /> Unlock full access now
                </button>
              </div>
            )}
          </>
        )}

        {/* MATCHES TAB */}
        {currentUser && activeTab === "matches" && (
          <div>
            <div className="mb-7">
              <div className="text-3xl font-semibold tracking-tight">Your connections</div>
              <p className="text-zinc-400 mt-1">People you&apos;ve shown interest in. Reach out when you unlock full access.</p>
            </div>

            {matches.length === 0 ? (
              <div className="border border-zinc-800 bg-zinc-900/50 rounded-3xl py-20 text-center">
                <Heart className="mx-auto mb-4 w-9 h-9 text-zinc-700" />
                <div className="text-xl font-medium">No matches yet</div>
                <p className="text-zinc-500 mt-1">Like profiles you connect with to build your list.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {matches.map((profile) => (
                  <div key={profile.id} onClick={() => openProfile(profile)} className="profile-card bg-zinc-900 border border-zinc-800 rounded-3xl p-5 cursor-pointer">
                    <div className="flex gap-4">
                      <img src={profile.profilePhoto} alt="" className="w-16 h-16 rounded-2xl object-cover" />
                      <div className="flex-1 min-w-0 pt-0.5">
                        <div className="font-semibold text-lg">{profile.name}, {profile.age}</div>
                        <div className="text-sm text-zinc-400 truncate">{profile.location}</div>
                        <div className="mt-3 text-sm line-clamp-2 text-zinc-400">{profile.bio}</div>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); startChat(profile); }} 
                      className="mt-5 w-full py-2.5 text-sm bg-white text-black rounded-2xl font-semibold flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" /> Send a message
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MESSAGES TAB */}
        {currentUser && activeTab === "messages" && (
          <div className="max-w-2xl">
            <div className="mb-6">
              <div className="text-3xl font-semibold tracking-tight">Messages</div>
              <p className="text-zinc-400">Your conversations. Only available to premium members.</p>
            </div>
            {!isPremium ? (
              <div className="border border-zinc-800 rounded-3xl p-9 text-center bg-zinc-900">
                <Lock className="mx-auto mb-3 w-8 h-8 text-zinc-600" />
                <div className="font-medium mb-2">Messages are locked for free accounts</div>
                <button onClick={() => setShowPayment(true)} className="findo-gradient px-8 py-2.5 text-sm font-medium mt-2 rounded-2xl">
                  Unlock messaging — ${ACCESS_FEE} one time
                </button>
              </div>
            ) : (
              <div className="text-sm text-zinc-400">Start a conversation from the Browse or Matches tab. All chats appear here.</div>
            )}
          </div>
        )}
      </div>

      {/* FOOTER */}
      <footer className="border-t border-zinc-800 py-8 text-center text-xs text-zinc-500">
        Findo Dating — Real connections. One small fee. Lifetime access. &copy; {new Date().getFullYear()}
      </footer>

      {/* LOGIN MODAL */}
      {showLogin && (
        <div className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-center p-6" onClick={() => setShowLogin(false)}>
          <div className="modal bg-zinc-900 rounded-3xl w-full max-w-md p-8" onClick={e => e.stopPropagation()}>
            <div className="text-3xl font-semibold tracking-tighter mb-1">Welcome back</div>
            <div className="text-zinc-400 mb-8">Log in to find your match</div>

            <form onSubmit={handleLogin} className="space-y-4">
              <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} placeholder="Email address" required className="w-full bg-zinc-950 border border-zinc-700 px-4 py-3 rounded-2xl focus:outline-none focus:border-zinc-500" />
              <input type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} placeholder="Password" required className="w-full bg-zinc-950 border border-zinc-700 px-4 py-3 rounded-2xl focus:outline-none focus:border-zinc-500" />
              {authError && <p className="text-red-400 text-sm">{authError}</p>}
              <button type="submit" disabled={isLoading} className="findo-gradient w-full py-3.5 font-semibold rounded-2xl mt-2 disabled:opacity-70">
                {isLoading ? "Logging in..." : "Log in to Findo"}
              </button>
            </form>

            <div className="text-center mt-6 text-sm">
              Don&apos;t have an account? <button onClick={() => { setShowLogin(false); setShowSignup(true); }} className="text-rose-400 hover:underline">Join now</button>
            </div>

            <div className="mt-5 pt-4 border-t border-zinc-800 text-[11px] text-center text-zinc-500">Demo: Use any seeded email + password <span className="font-mono">demo123</span></div>
          </div>
        </div>
      )}

      {/* SIGNUP MODAL */}
      {showSignup && (
        <div className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-center p-6" onClick={() => setShowSignup(false)}>
          <div className="modal bg-zinc-900 rounded-3xl w-full max-w-lg p-8" onClick={e => e.stopPropagation()}>
            <div className="font-semibold text-3xl tracking-tighter mb-1">Create your free account</div>
            <p className="text-zinc-400 mb-6">Start browsing singles instantly. Pay once later to unlock messaging.</p>

            <form onSubmit={handleSignup} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <input type="text" placeholder="Full name" value={signupData.name} onChange={e => setSignupData({ ...signupData, name: e.target.value })} required className="bg-zinc-950 border border-zinc-700 px-4 py-3 rounded-2xl" />
                <input type="email" placeholder="Email" value={signupData.email} onChange={e => setSignupData({ ...signupData, email: e.target.value })} required className="bg-zinc-950 border border-zinc-700 px-4 py-3 rounded-2xl" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <input type="password" placeholder="Password" value={signupData.password} onChange={e => setSignupData({ ...signupData, password: e.target.value })} required className="bg-zinc-950 border border-zinc-700 px-4 py-3 rounded-2xl" />
                <input type="number" placeholder="Age" value={signupData.age} onChange={e => setSignupData({ ...signupData, age: parseInt(e.target.value) })} min="18" max="65" required className="bg-zinc-950 border border-zinc-700 px-4 py-3 rounded-2xl" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <select value={signupData.gender} onChange={e => setSignupData({ ...signupData, gender: e.target.value })} className="bg-zinc-950 border border-zinc-700 px-4 py-3 rounded-2xl">
                  <option value="female">Woman</option>
                  <option value="male">Man</option>
                </select>
                <select value={signupData.lookingFor} onChange={e => setSignupData({ ...signupData, lookingFor: e.target.value })} className="bg-zinc-950 border border-zinc-700 px-4 py-3 rounded-2xl">
                  <option value="men">Looking for men</option>
                  <option value="women">Looking for women</option>
                  <option value="both">Looking for anyone</option>
                </select>
              </div>

              <input type="text" placeholder="City, State" value={signupData.location} onChange={e => setSignupData({ ...signupData, location: e.target.value })} required className="bg-zinc-950 border border-zinc-700 px-4 py-3 w-full rounded-2xl" />

              <textarea placeholder="Write a short bio (who you are and what you're looking for)" value={signupData.bio} onChange={e => setSignupData({ ...signupData, bio: e.target.value })} required rows={3} className="bg-zinc-950 border border-zinc-700 px-4 py-3 w-full rounded-2xl resize-y" />

              {authError && <p className="text-red-400 text-sm">{authError}</p>}

              <button type="submit" disabled={isLoading} className="findo-gradient w-full py-3.5 mt-2 font-semibold rounded-2xl disabled:opacity-70">
                {isLoading ? "Creating account..." : "Create my free profile"}
              </button>
            </form>

            <div className="text-xs text-center mt-5 text-zinc-500">Free to join. One-time fee of ${ACCESS_FEE} unlocks full viewing + messaging.</div>
          </div>
        </div>
      )}

      {/* PROFILE DETAIL MODAL */}
      {showProfile && selectedProfile && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4" onClick={() => setShowProfile(false)}>
          <div className="modal bg-zinc-900 rounded-3xl max-w-xl w-full overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="relative h-[340px]">
              <img src={selectedProfile.profilePhoto} alt="" className={`w-full h-full object-cover ${!isPremium ? "blur-[18px]" : ""}`} />
              <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/60 to-zinc-900"></div>

              {!isPremium && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-black/80 px-6 py-3 rounded-2xl text-sm flex items-center gap-2">
                    <Lock className="w-4 h-4" /> Unlock to view full profile
                  </div>
                </div>
              )}

              <button onClick={() => setShowProfile(false)} className="absolute top-4 right-4 bg-black/60 hover:bg-black px-4 py-1.5 rounded-full text-xs">Close</button>
            </div>

            <div className="p-8 -mt-7 relative">
              <div className="flex justify-between items-end">
                <div>
                  <div className="text-4xl font-semibold tracking-tighter">{selectedProfile.name}</div>
                  <div className="flex items-center gap-2 text-xl text-zinc-400">
                    {selectedProfile.age} • {selectedProfile.gender} looking for {selectedProfile.lookingFor}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm mt-1 text-zinc-400">
                    <MapPin className="w-4 h-4" /> {selectedProfile.location}
                  </div>
                </div>
                <div className="text-right">
                  <button onClick={() => likeProfile(selectedProfile.id)} className="like-btn flex flex-col items-center text-rose-400 hover:text-rose-300">
                    <Heart className={`w-8 h-8 ${hasLiked(selectedProfile.id) ? "fill-current" : ""}`} />
                    <div className="text-xs tracking-widest mt-0.5">LIKE</div>
                  </button>
                </div>
              </div>

              <div className="mt-7 pt-7 border-t border-zinc-800 text-[15px] leading-relaxed text-zinc-200">
                {selectedProfile.bio}
              </div>

              <div className="mt-8 flex gap-3">
                <button onClick={() => startChat(selectedProfile)} className="flex-1 py-3.5 bg-white hover:bg-white/90 text-zinc-950 rounded-2xl font-semibold flex items-center justify-center gap-2">
                  <MessageCircle className="w-5 h-5" /> Message {selectedProfile.name.split(" ")[0]}
                </button>
                {!isPremium && (
                  <button onClick={() => setShowPayment(true)} className="flex-1 py-3.5 border border-zinc-700 hover:bg-zinc-950 rounded-2xl font-medium flex items-center justify-center gap-2">
                    <Unlock className="w-4 h-4" /> Unlock full access
                  </button>
                )}
              </div>
              <p className="text-[10px] text-center mt-3 text-zinc-500">Findo • Safe &amp; respectful connections</p>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT MODAL */}
      {showPayment && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-6" onClick={() => setShowPayment(false)}>
          <div className="modal bg-zinc-900 rounded-3xl w-full max-w-md p-9" onClick={e => e.stopPropagation()}>
            <div className="flex justify-center mb-4">
              <div className="premium-badge px-4 py-1 text-sm font-semibold rounded-full flex items-center gap-1">
                <Star className="w-4 h-4" /> ONE-TIME PAYMENT
              </div>
            </div>

            <div className="text-center">
              <div className="text-6xl font-semibold tabular-nums tracking-tighter">${ACCESS_FEE}</div>
              <div className="text-zinc-400 -mt-1">lifetime access</div>
            </div>

            <div className="my-8 space-y-2 text-sm">
              <div className="flex items-center gap-3"><Unlock className="text-rose-400 w-4 h-4" /> See all profile photos clearly</div>
              <div className="flex items-center gap-3"><MessageCircle className="text-rose-400 w-4 h-4" /> Message any single instantly</div>
              <div className="flex items-center gap-3"><Heart className="text-rose-400 w-4 h-4" /> Unlimited likes &amp; matches</div>
              <div className="flex items-center gap-3"><Star className="text-rose-400 w-4 h-4" /> Full access forever</div>
            </div>

            <button
              onClick={unlockFullAccess}
              disabled={paymentLoading}
              className="findo-gradient w-full py-[17px] rounded-2xl font-semibold text-lg disabled:opacity-60 flex justify-center items-center gap-2"
            >
              {paymentLoading ? "Processing..." : `Pay $${ACCESS_FEE} — Unlock Now`}
            </button>

            <div className="text-xs text-center mt-4 text-zinc-500">Secure demo checkout • No card required in demo</div>
          </div>
        </div>
      )}

      {/* CHAT MODAL */}
      {showMessages && chatPartner && (
        <div className="fixed inset-0 bg-black/80 z-[95] flex items-center justify-center p-4" onClick={() => setShowMessages(false)}>
          <div className="modal w-full max-w-lg bg-zinc-900 rounded-3xl overflow-hidden flex flex-col" style={{ height: "min(620px, 86vh)" }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950">
              <div className="flex items-center gap-3">
                <img src={chatPartner.profilePhoto} alt="" className="w-9 h-9 rounded-full object-cover" />
                <div>
                  <div className="font-semibold">{chatPartner.name}</div>
                  <div className="text-xs text-emerald-400">Online now</div>
                </div>
              </div>
              <button onClick={() => setShowMessages(false)} className="text-sm px-4 py-1 text-zinc-400 hover:text-white">Close</button>
            </div>

            {/* Messages */}
            <div className="flex-1 p-5 overflow-y-auto space-y-3 bg-zinc-950/60 text-sm">
              {chatHistory.length === 0 && (
                <div className="text-center text-xs text-zinc-500 py-10">Say hello to {chatPartner.name.split(" ")[0]}. Be respectful and genuine.</div>
              )}
              {chatHistory.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.from === currentUser?.name ? "justify-end" : ""}`}>
                  <div className={`message-bubble px-4 py-2.5 rounded-3xl ${msg.from === currentUser?.name ? "bg-rose-600" : "bg-zinc-800"}`}>
                    {msg.content}
                    <div className="text-[10px] text-right mt-0.5 opacity-60">{msg.time}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-900 flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Type a message..."
                className="flex-1 bg-zinc-950 border border-zinc-700 rounded-2xl px-5 py-3 text-sm focus:outline-none focus:border-zinc-500"
              />
              <button onClick={sendMessage} className="findo-gradient px-7 rounded-2xl font-medium">Send</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
