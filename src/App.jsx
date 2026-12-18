import { useState, useEffect, useRef } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { auth, googleProvider, githubProvider } from "./firebase";
import AuroraCanvas from "./components/AuroraCanvas";
import { Eye, EyeOff } from "lucide-react";

export default function App() {
  const [user, setUser] = useState(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | error | dissolving | success
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [burstEvent, setBurstEvent] = useState(null);

  const cardRef = useRef(null);

  const triggerCardBurst = (type) => {
    if (cardRef.current) {
      setBurstEvent({
        rect: cardRef.current.getBoundingClientRect(),
        type,
        id: Date.now(),
      });
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Play dissolve animation if card is currently visible
        if (cardRef.current) {
          setStatus("dissolving");
          triggerCardBurst("dissolve");
          setTimeout(() => {
            setStatus("success");
            setShowWelcome(true);
          }, 850);
        } else {
          setStatus("success");
          setShowWelcome(true);
        }
      } else {
        setUser(null);
        setShowWelcome(false);
        setStatus("idle");
      }
    });
    return () => unsub();
  }, []);

  const triggerError = (msg) => {
    setErrorMsg(msg);
    setStatus("error");
    triggerCardBurst("error");
    setTimeout(() => {
      setStatus((prev) => (prev === "error" ? "idle" : prev));
    }, 2000);
  };

  const formatFirebaseError = (code) => {
    switch (code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Invalid email or password";
      case "auth/email-already-in-use":
        return "Email already registered";
      case "auth/weak-password":
        return "Password must be at least 6 characters";
      case "auth/popup-closed-by-user":
        return "Sign-in cancelled";
      default:
        return "Authentication failed. Try again.";
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      if (isSignUp) {
        const res = await createUserWithEmailAndPassword(auth, email, password);
        if (name.trim()) {
          await updateProfile(res.user, { displayName: name.trim() });
          setUser({ ...res.user, displayName: name.trim() });
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      triggerError(formatFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider) => {
    setErrorMsg("");
    setLoading(true);
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      triggerError(formatFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setEmail("");
    setPassword("");
    setName("");
  };

  const displayName =
    user?.displayName || user?.email?.split("@")[0] || "Explorer";

  return (
    <div className="app-wrapper">
      <AuroraCanvas status={status} burstEvent={burstEvent} />

      <main className="content-layer">
        {showWelcome && user ? (
          <div className="welcome-screen">
            <h1>Welcome to the sky, {displayName}</h1>
            <button onClick={handleSignOut} className="signout-btn">
              Sign out
            </button>
          </div>
        ) : (
          <div
            ref={cardRef}
            className={`auth-card ${
              status === "error"
                ? "card-error"
                : status === "dissolving"
                ? "card-dissolve"
                : ""
            }`}
          >
            {/* Aurora entry scanline */}
            <div className="aurora-scanline" />

            <div className="card-header">
              <h2>{isSignUp ? "Create account" : "Welcome back"}</h2>
              <p>{isSignUp ? "Sign up to enter the sky" : "Sign in to continue"}</p>
            </div>

            <form onSubmit={handleEmailAuth} className="auth-form">
              {isSignUp && (
                <div className="field-wrap">
                  <input
                    type="text"
                    placeholder="Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="field-wrap">
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="field-wrap pass-wrap">
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPass(!showPass)}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              {errorMsg && <p className="error-text">{errorMsg}</p>}

              <button type="submit" className="primary-btn" disabled={loading}>
                <span>
                  {loading ? "Signing in..." : isSignUp ? "Sign up" : "Sign in"}
                </span>
              </button>
            </form>

            <div className="divider">
              <span>or</span>
            </div>

            <div className="oauth-row">
              <button
                type="button"
                className="oauth-btn"
                onClick={() => handleOAuth(googleProvider)}
                disabled={loading}
              >
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                </svg>
                Google
              </button>

              <button
                type="button"
                className="oauth-btn"
                onClick={() => handleOAuth(githubProvider)}
                disabled={loading}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.98 10.98 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                GitHub
              </button>
            </div>

            <p className="toggle-text">
              {isSignUp ? "Already have an account?" : "New here?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setErrorMsg("");
                }}
              >
                {isSignUp ? "Sign in" : "Create account"}
              </button>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}