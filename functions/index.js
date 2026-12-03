const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { randomUUID } = require('node:crypto');

initializeApp();
setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });
const db = getFirestore();

function requireAuth(request) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.');
  return request.auth.uid;
}

exports.acceptRequest = onCall(async (request) => {
  const uid = requireAuth(request);
  const requestId = String(request.data?.requestId || '');
  if (!/^[A-Za-z0-9_-]{1,150}$/.test(requestId)) {
    throw new HttpsError('invalid-argument', 'Invalid request ID.');
  }

  const requestRef = db.collection('requests').doc(requestId);
  const tutorRef = db.collection('users').doc(uid);
  const roomId = `KuppiyaLive-${randomUUID()}`;

  await db.runTransaction(async (tx) => {
    const [requestSnap, tutorSnap] = await Promise.all([
      tx.get(requestRef), tx.get(tutorRef)
    ]);
    if (!requestSnap.exists) throw new HttpsError('not-found', 'Request not found.');
    if (!tutorSnap.exists || tutorSnap.get('roleMode') !== 'tutor') {
      throw new HttpsError('permission-denied', 'Only registered tutors can accept requests.');
    }
    const data = requestSnap.data();
    if (data.status !== 'open') throw new HttpsError('failed-precondition', 'This request was already accepted.');
    if (data.studentId === uid) throw new HttpsError('permission-denied', 'You cannot accept your own request.');

    tx.update(requestRef, {
      status: 'active',
      tutorId: uid,
      tutorName: tutorSnap.get('fullName') || 'Tutor',
      jitsiRoomId: roomId,
      startedAt: FieldValue.serverTimestamp()
    });
  });
  return { success: true };
});

exports.completeSession = onCall(async (request) => {
  const uid = requireAuth(request);
  const requestId = String(request.data?.requestId || '');
  const rating = Number(request.data?.rating);
  const comment = String(request.data?.comment || '').trim().slice(0, 1000);
  if (!/^[A-Za-z0-9_-]{1,150}$/.test(requestId) ||
      !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpsError('invalid-argument', 'Invalid session or rating.');
  }

  const requestRef = db.collection('requests').doc(requestId);
  const reviewRef = db.collection('reviews').doc(requestId);

  await db.runTransaction(async (tx) => {
    const sessionSnap = await tx.get(requestRef);
    if (!sessionSnap.exists) throw new HttpsError('not-found', 'Session not found.');
    const session = sessionSnap.data();
    if (session.studentId !== uid) {
      throw new HttpsError('permission-denied', 'Only the student who requested the session can submit its review.');
    }
    if (session.status !== 'active') {
      throw new HttpsError('failed-precondition', 'This session is not active.');
    }
    const tutorRef = db.collection('users').doc(session.tutorId);
    const [tutorSnap, reviewSnap] = await Promise.all([tx.get(tutorRef), tx.get(reviewRef)]);
    if (!tutorSnap.exists) throw new HttpsError('not-found', 'Tutor profile not found.');
    if (reviewSnap.exists) throw new HttpsError('already-exists', 'This session has already been reviewed.');

    const tutor = tutorSnap.data();
    const count = Number(tutor.sessionsCompleted || 0);
    const previousRating = Number(tutor.rating || 5);
    const updates = {
      sessionsCompleted: count + 1,
      rating: Number(((previousRating * count + rating) / (count + 1)).toFixed(2)),
      karmaPoints: Number(tutor.karmaPoints || 0) + (session.sessionType === 'free' ? 10 : 0)
    };
    // Never credit priority earnings until a real payment gateway webhook
    // confirms payment. The current app has no payment integration.
    if (session.sessionType === 'priority' && session.paymentStatus === 'paid') {
      updates.earnings = Number(tutor.earnings || 0) + 180;
    }

    tx.update(requestRef, { status: 'completed', completedAt: FieldValue.serverTimestamp() });
    tx.update(tutorRef, updates);
    tx.create(reviewRef, {
      requestId,
      studentId: uid,
      studentName: session.studentName || 'Student',
      tutorId: session.tutorId,
      rating,
      comment,
      createdAt: FieldValue.serverTimestamp()
    });
  });
  return { success: true };
});
