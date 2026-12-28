// Dynamic Firebase v11 Modular SDK wrapper (Zero-crash fallback when unconfigured)

let firebaseReady = false;
let authInstance = null;
let dbInstance = null;
let currentUser = null;
let sdkModules = null;

export async function initFirebase(configJsonString, onAuthChange) {
  if (!configJsonString || !configJsonString.trim()) {
    firebaseReady = false;
    onAuthChange?.(null);
    return { ok: false, reason: 'No Firebase config provided' };
  }

  let parsed;
  try {
    parsed = JSON.parse(configJsonString);
    if (!parsed.apiKey || !parsed.projectId) {
      throw new Error('Missing apiKey or projectId');
    }
  } catch (err) {
    return { ok: false, reason: `Invalid Firebase JSON: ${err.message}` };
  }

  try {
    const [appMod, authMod, fsMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js')
    ]);

    sdkModules = { appMod, authMod, fsMod };
    const existing = appMod.getApps();
    const app = existing.length ? existing[0] : appMod.initializeApp(parsed);
    authInstance = authMod.getAuth(app);
    dbInstance = fsMod.getFirestore(app);
    firebaseReady = true;

    authMod.onAuthStateChanged(authInstance, (user) => {
      currentUser = user;
      onAuthChange?.(user);
    });

    return { ok: true };
  } catch (err) {
    firebaseReady = false;
    return { ok: false, reason: err.message };
  }
}

export async function signInWithGoogle() {
  if (!firebaseReady || !authInstance || !sdkModules) {
    throw new Error('Add your Firebase Web Config JSON in Settings first.');
  }
  const provider = new sdkModules.authMod.GoogleAuthProvider();
  const result = await sdkModules.authMod.signInWithPopup(authInstance, provider);
  return result.user;
}

export async function signOutUser() {
  if (!firebaseReady || !authInstance || !sdkModules) return;
  await sdkModules.authMod.signOut(authInstance);
}

export function getActiveUser() {
  return currentUser;
}

export function watchJobDocument(jobId, onUpdate) {
  if (!firebaseReady || !dbInstance || !sdkModules || !currentUser) return () => {};
  const { doc, onSnapshot } = sdkModules.fsMod;
  const ref = doc(dbInstance, 'users', currentUser.uid, 'jobs', jobId);
  return onSnapshot(ref, (snap) => {
    if (snap.exists()) onUpdate(snap.data());
  });
}
