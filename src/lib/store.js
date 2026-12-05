/**
 * StudyPair data layer.
 *
 * The server is the source of truth. This module keeps a small in-memory cache that the screens read
 * synchronously (so they stay simple), refreshes it from the API, and applies changes optimistically:
 * the UI updates immediately, the request is sent in the background, and on failure the change is
 * rolled back from the server and an error toast is shown.
 *
 * Nothing is persisted in the browser (no localStorage): data lives in the server's database.
 */
import { api } from "./api";
import { toast } from "../components/ui/Toast";

// Event keys screens listen for (kept stable: pages filter on `detail.key`).
export const STORAGE_KEYS = {
    COURSES: "studypair_courses_v2",
    REQUESTS: "studypair_requests_v2",
    INCOMING: "studypair_incoming_v1",
    NOTIFICATIONS: "studypair_notifications_v2",
    APPLICATIONS: "studypair_applications_v1",
    AVAILABILITY: "studypair_availability_v1",
};

const EMPTY = () => ({ courses: [], requests: [], incoming: [], notifications: [], applications: [], availability: [] });
let cache = EMPTY();
let pollTimer = null;
let generation = 0; // bumps on reset so late responses from a previous session are ignored

const FETCHERS = {
    courses: ["/courses/", STORAGE_KEYS.COURSES],
    requests: ["/requests/", STORAGE_KEYS.REQUESTS],
    incoming: ["/requests/?as=tutor", STORAGE_KEYS.INCOMING],
    notifications: ["/notifications/", STORAGE_KEYS.NOTIFICATIONS],
    applications: ["/applications/", STORAGE_KEYS.APPLICATIONS],
    availability: ["/availability/", STORAGE_KEYS.AVAILABILITY],
};

function emit(key) {
    window.dispatchEvent(new CustomEvent("studypair_store_updated", { detail: { key } }));
}

function set(name, value) {
    cache = { ...cache, [name]: value };
    emit(FETCHERS[name][1]);
}

function fail(err, fallback) {
    toast.error(err?.message && err.status ? err.message : fallback);
}

/** Re-read one collection from the server. */
export async function refresh(name) {
    const gen = generation;
    const [path] = FETCHERS[name];
    try {
        const data = await api.get(path);
        if (gen !== generation) return;
        if (name === "notifications") announceNew(data);
        set(name, data);
    } catch {
        /* keep what we have; the next poll will try again */
    }
}

export function syncAll() {
    startPolling();
    return Promise.allSettled(Object.keys(FETCHERS).map((n) => refresh(n)));
}

/** Forget everything (sign-out / expired session). */
export function resetStore() {
    generation += 1;
    cache = EMPTY();
    stopPolling();
    Object.values(FETCHERS).forEach(([, key]) => emit(key));
}

function startPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(() => {
        if (document.visibilityState !== "visible") return;
        refresh("notifications");
        refresh("incoming");
        refresh("requests");
        refresh("applications");
    }, 30000);
}

function stopPolling() {
    clearInterval(pollTimer);
    pollTimer = null;
}

// Device notification for notifications that arrived since the last refresh.
function announceNew(next) {
    const known = new Set(cache.notifications.map((n) => n.id));
    if (!known.size || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    next
        .filter((n) => n.unread && !known.has(n.id))
        .slice(0, 3)
        .forEach((n) => {
            try {
                navigator.serviceWorker?.ready.then((reg) => reg.showNotification(n.title, { body: n.message, icon: "/icon-192.png", badge: "/favicon.svg", data: { url: "/app/notifications" } }));
            } catch {
                /* ignore */
            }
        });
}

const tempId = (p) => `tmp_${p}_${Math.random().toString(36).slice(2)}`;

// -------------------------------------------------------------
// Reads
// -------------------------------------------------------------
export const getAvailability = () => cache.availability;
export const getApplications = () => cache.applications;
export const getCourses = () => cache.courses;
export const getRequests = () => cache.requests;
export const getIncomingRequests = () => cache.incoming;
export const getNotifications = () => cache.notifications;

// -------------------------------------------------------------
// Tutor availability
// -------------------------------------------------------------
export function addAvailabilitySlot(slot) {
    const temp = { id: tempId("slot"), ...slot };
    set("availability", [...cache.availability, temp]);
    api
        .post("/availability/", { day: slot.day, start: slot.start, end: slot.end, type: slot.type, ...(slot.maxSpots ? { maxSpots: slot.maxSpots } : {}) })
        .then((created) => set("availability", cache.availability.map((s) => (s.id === temp.id ? created : s))))
        .catch((err) => {
            set("availability", cache.availability.filter((s) => s.id !== temp.id));
            fail(err, "Could not save that slot.");
        });
    return temp;
}

export function deleteAvailabilitySlot(id) {
    const before = cache.availability;
    set("availability", before.filter((s) => s.id !== id));
    if (String(id).startsWith("tmp_")) return cache.availability;
    api.delete(`/availability/${id}/`).catch((err) => {
        fail(err, "Could not remove that slot.");
        refresh("availability");
    });
    return cache.availability;
}

// -------------------------------------------------------------
// Tutor applications (admin sees everyone's)
// -------------------------------------------------------------
export function addApplication(data) {
    const temp = { id: tempId("app"), status: "pending", appliedOn: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), ...data };
    set("applications", [temp, ...cache.applications]);
    api
        .post("/applications/", { code: data.code, title: data.title, justification: data.justification })
        .then((created) => set("applications", cache.applications.map((a) => (a.id === temp.id ? created : a))))
        .catch((err) => {
            set("applications", cache.applications.filter((a) => a.id !== temp.id));
            fail(err, "Could not submit your application.");
        });
    return temp;
}

/** Admin review. The server rejects anyone who is not an admin. */
export function updateApplicationStatus(id, status, reviewNote = "") {
    const current = cache.applications.find((a) => a.id === id);
    if (!current) return null;
    const updated = { ...current, status, ...(reviewNote ? { reviewNote } : {}) };
    set("applications", cache.applications.map((a) => (a.id === id ? updated : a)));
    api
        .patch(`/applications/${id}/review/`, { status, ...(reviewNote ? { reviewNote } : {}) })
        .then((saved) => set("applications", cache.applications.map((a) => (a.id === id ? saved : a))))
        .catch((err) => {
            fail(err, "Could not save that review.");
            refresh("applications");
        });
    return updated;
}

export function deleteApplication(id) {
    set("applications", cache.applications.filter((a) => a.id !== id));
    api.delete(`/applications/${id}/`).catch((err) => {
        fail(err, "Could not withdraw that application.");
        refresh("applications");
    });
    return cache.applications;
}

// -------------------------------------------------------------
// Courses (created only from an approved application; enforced by the server)
// -------------------------------------------------------------
export function addCourse(c) {
    const temp = { id: tempId("course"), students: 0, sessions: 0, ...c };
    set("courses", [temp, ...cache.courses]);
    api
        .post("/courses/", {
            applicationId: c.applicationId,
            description: c.description,
            format: c.format,
            place: c.place,
            time: c.time,
            type: c.type,
            maxSpots: c.maxSpots,
            whatsappGroupLink: c.whatsappGroupLink || "",
        })
        .then((created) => set("courses", cache.courses.map((x) => (x.id === temp.id ? created : x))))
        .catch((err) => {
            set("courses", cache.courses.filter((x) => x.id !== temp.id));
            fail(err, "Could not publish that course.");
        });
    return temp;
}

export function deleteCourse(courseId) {
    set("courses", cache.courses.filter((c) => c.id !== courseId));
    api.delete(`/courses/${courseId}/`).catch((err) => {
        fail(err, "Could not remove that course.");
        refresh("courses");
    });
    return cache.courses;
}

// -------------------------------------------------------------
// Session requests
// -------------------------------------------------------------
/**
 * Sends a request for a slot. Resolves with the saved request, rejects with an ApiError.
 * The caller shows its own optimistic state; the cache is refreshed from the server result.
 */
export async function addRequest({ slotId, courseId, topic, message }) {
    const created = await api.post("/requests/", {
        slotId,
        ...(courseId ? { courseId } : {}),
        ...(topic ? { topic } : {}),
        ...(message ? { message } : {}),
    });
    set("requests", [created, ...cache.requests]);
    refresh("notifications");
    return created;
}

export function updateRequestStatus(requestId, status, optionalReason = "") {
    const find = (list) => list.find((r) => r.id === requestId);
    const current = find(cache.incoming) || find(cache.requests);
    if (!current) return null;
    const updated = { ...current, status, ...(optionalReason ? { reason: optionalReason } : {}) };
    const apply = (list) => list.map((r) => (r.id === requestId ? updated : r));
    set("requests", apply(cache.requests));
    set("incoming", apply(cache.incoming));
    api
        .patch(`/requests/${requestId}/status/`, { status: status === "confirmed" ? "accepted" : status, ...(optionalReason ? { reason: optionalReason } : {}) })
        .then(() => Promise.all([refresh("requests"), refresh("incoming"), refresh("notifications")]))
        .catch((err) => {
            fail(err, "Could not update that request.");
            refresh("requests");
            refresh("incoming");
        });
    return updated;
}

// -------------------------------------------------------------
// Notifications (created by the server)
// -------------------------------------------------------------
export function markNotificationAsRead(id) {
    const updated = cache.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n));
    set("notifications", updated);
    api.patch(`/notifications/${id}/read/`).catch(() => refresh("notifications"));
    return updated;
}

export function clearAllNotifications() {
    set("notifications", []);
    api.post("/notifications/clear/").catch(() => refresh("notifications"));
    return [];
}
