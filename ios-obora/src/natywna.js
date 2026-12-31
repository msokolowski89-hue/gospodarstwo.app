// Most między ekranami aplikacji (obora/index.html) a iPhonem.
// Zastępuje pliki lib/firebase-*-compat.js i dodaje window.NATYWNA.
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence } from 'firebase/auth';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

window.firebase = firebase;
window.NATYWNA = {
  // Bez tego Firebase ładuje w tle stronę logowania Google, a w aplikacji na iPhonie to się zawiesza.
  przygotuj(app) {
    initializeAuth(app._delegate, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  },
  async zaloguj(auth) {
    const w = await FirebaseAuthentication.signInWithGoogle();
    await auth.signInWithCredential(
      firebase.auth.GoogleAuthProvider.credential(w.credential.idToken, w.credential.accessToken));
  },
  wyloguj() { FirebaseAuthentication.signOut().catch(() => {}); },
  async udostepnij(plik) {
    const { uri } = await Filesystem.writeFile({
      path: plik.name, data: await plik.text(), directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ files: [uri] });
  },
};
