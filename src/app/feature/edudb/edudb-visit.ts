/** Tells EduDB that somebody uses this app, at most once a day. Guide: app-users.md in the learning repository. */
const APP = 'music'; // the slug of this app on EduDB

const PROJECT = 'learning-c2766';
const API_KEY = 'AIzaSyB2c85PUyTpz8Y92xGJDki2LAteOhQ-hY4'; // public: it only names the project
const DOCUMENTS = `projects/${PROJECT}/databases/(default)/documents`;

export async function reportVisit(): Promise<void> {
	// one tab at a time: two tabs opened together would make two visitors of one browser
	if (navigator.locks) await navigator.locks.request('edudb.visit', report);
	else await report();
}

async function report(): Promise<void> {
	try {
		const today = new Date().toISOString().slice(0, 10);

		if (localStorage.getItem('edudb.visitDay') === today) return;

		// a random number of this browser. It is not connected to the account of the person
		const id = localStorage.getItem('edudb.visitor') ?? crypto.randomUUID();

		localStorage.setItem('edudb.visitor', id);

		const response = await fetch(
			`https://firestore.googleapis.com/v1/${DOCUMENTS}:commit?key=${API_KEY}`,
			{
				method: 'POST',
				body: JSON.stringify({
					writes: [
						{
							update: { name: `${DOCUMENTS}/edudb_apps/${APP}/visitors/${id}`, fields: {} },
							// the time of the server, so a wrong clock on the device changes nothing
							updateTransforms: [{ fieldPath: 'seenAt', setToServerValue: 'REQUEST_TIME' }],
						},
					],
				}),
			},
		);

		if (response.ok) localStorage.setItem('edudb.visitDay', today);
	} catch {
		// offline, or storage is blocked: the next visit tries again
	}
}
