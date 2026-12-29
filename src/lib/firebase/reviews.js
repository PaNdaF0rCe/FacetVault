import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "./config";

const COLLECTION = "reviews";

export async function submitReview({ rating, text, name, location, anonymous }) {
  const review = {
    rating: Number(rating),
    text: text.trim(),
    name: anonymous ? "Anonymous" : (name.trim() || "Anonymous"),
    location: anonymous ? "" : (location.trim() || ""),
    anonymous: Boolean(anonymous),
    approved: false, // hidden until the admin approves it; the rules enforce this
    createdAt: serverTimestamp(),
  };
  return addDoc(collection(db, COLLECTION), review);
}

// Sorted here rather than in the query, which would need a composite index.
async function getReviews(approved) {
  const snap = await getDocs(query(collection(db, COLLECTION), where("approved", "==", approved)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

export async function getApprovedReviews(max = 20) {
  return (await getReviews(true)).slice(0, max);
}

export function getPendingReviews() {
  return getReviews(false);
}

export function approveReview(id) {
  return updateDoc(doc(db, COLLECTION, id), { approved: true });
}

export function deleteReview(id) {
  return deleteDoc(doc(db, COLLECTION, id));
}
