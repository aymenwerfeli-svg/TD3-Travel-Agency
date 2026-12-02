import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./Login.module.css";

const API_BASE_URL = "http://localhost:8080/api/auth";

type Mode = "login" | "register";

type Errors = {
  nom?: string;
  email?: string;
  password?: string;
};

type AuthUser = {
  id: number;
  nom: string;
  email: string;
};

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function Login() {
  const [mode, setMode] = useState<Mode>("login");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(readStoredUser);

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setError({});
    setServerError("");
    setSuccessMessage("");
  }

  function validateForm(): Errors {
    const newError: Errors = {};

    if (mode === "register" && !nom.trim()) {
      newError.nom = "Veuillez saisir votre nom";
    }

    if (!email.trim()) {
      newError.email = "Veuillez saisir votre email";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newError.email = "Adresse email invalide";
    }

    if (!password.trim()) {
      newError.password = "Veuillez saisir votre mot de passe";
    } else if (password.length < 8) {
      newError.password = "Le mot de passe doit contenir au moins 8 caractères";
    } else if (!/[A-Z]/.test(password)) {
      newError.password = "Le mot de passe doit contenir au moins une lettre majuscule";
    } else if (!/[0-9]/.test(password)) {
      newError.password = "Le mot de passe doit contenir au moins un chiffre";
    } else if (!/[^A-Za-z0-9]/.test(password)) {
      newError.password = "Le mot de passe doit contenir au moins un caractère spécial";
    }

    return newError;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const newError = validateForm();
    setError(newError);
    if (Object.keys(newError).length > 0) return;

    setLoading(true);
    try {
      if (mode === "login") {
        const res = await fetch(`${API_BASE_URL}/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });

        if (!res.ok) {
          const msg = await res.text();
          setServerError(msg || "Échec de la connexion");
          return;
        }

        const data = (await res.json()) as {
          id: number;
          nom: string;
          email: string;
          message: string;
        };
        const authUser: AuthUser = { id: data.id, nom: data.nom, email: data.email };
        localStorage.setItem("user", JSON.stringify(authUser));
        setUser(authUser);
        setSuccessMessage(data.message || "Connexion réussie !");
        setPassword("");
      } else {
        const res = await fetch(`${API_BASE_URL}/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nom: nom.trim(),
            email: email.trim(),
            password,
          }),
        });

        const msg = await res.text();
        if (!res.ok) {
          setServerError(msg || "Échec de l'inscription");
          return;
        }

        setMode("login");
        setPassword("");
        setError({});
        setSuccessMessage(msg || "Utilisateur enregistré avec succès ! Connectez-vous.");
      }
    } catch {
      setServerError(
        "Impossible de joindre le serveur. Vérifiez que le backend Spring Boot tourne sur http://localhost:8080."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("user");
    setUser(null);
    setSuccessMessage("");
    setServerError("");
  }

  if (user) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.card}>
          <h2 className={styles.title}>Espace voyageur</h2>
          <p className={styles.subtitle}>Vous êtes connecté</p>

          {successMessage && (
            <p className={styles.success} role="status">
              {successMessage}
            </p>
          )}

          <div className={styles.userInfo}>
            <div>
              <strong>Nom :</strong> {user.nom}
            </div>
            <div>
              <strong>Email :</strong> {user.email}
            </div>
          </div>

          <button className={styles.button} type="button" onClick={handleLogout}>
            Se déconnecter
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <form className={styles.card} onSubmit={handleSubmit} noValidate>
        <div className={styles.tabs}>
          <button
            type="button"
            className={`${styles.tab} ${mode === "login" ? styles.tabActive : ""}`}
            onClick={() => switchMode("login")}
          >
            Connexion
          </button>
          <button
            type="button"
            className={`${styles.tab} ${mode === "register" ? styles.tabActive : ""}`}
            onClick={() => switchMode("register")}
          >
            Inscription
          </button>
        </div>

        <h2 className={styles.title}>
          {mode === "login" ? "Connexion" : "Créer un compte"}
        </h2>
        <p className={styles.subtitle}>
          {mode === "login"
            ? "Accédez à votre espace voyageur"
            : "Inscrivez-vous pour réserver vos voyages"}
        </p>

        {successMessage && (
          <p className={styles.success} role="status">
            {successMessage}
          </p>
        )}

        {serverError && (
          <p className={styles.serverError} role="alert">
            {serverError}
          </p>
        )}

        {mode === "register" && (
          <>
            <label className={styles.label} htmlFor="nom">
              Nom complet
            </label>
            <input
              className={`${styles.input} ${error.nom ? styles.inputError : ""}`}
              type="text"
              id="nom"
              placeholder="Votre nom"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
            />
            {error.nom && <p className={styles.fieldError}>{error.nom}</p>}
          </>
        )}

        <label className={styles.label} htmlFor="email">
          Email
        </label>
        <input
          className={`${styles.input} ${error.email ? styles.inputError : ""}`}
          type="email"
          id="email"
          placeholder="choisir votre email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {error.email && <p className={styles.fieldError}>{error.email}</p>}

        <label className={styles.label} htmlFor="password">
          Mot de passe
        </label>
        <input
          className={`${styles.input} ${error.password ? styles.inputError : ""}`}
          type="password"
          id="password"
          placeholder="******"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error.password && <p className={styles.fieldError}>{error.password}</p>}

        <button className={styles.button} type="submit" disabled={loading}>
          {loading
            ? "Chargement..."
            : mode === "login"
              ? "Se connecter"
              : "S'inscrire"}
        </button>
      </form>
    </div>
  );
}

export default Login;
