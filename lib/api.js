/** Calls one of this site's API routes. Throws an Error with a readable message. */
export async function callApi(path, body, method = 'POST') {
    const response = await fetch(path, {
        method,
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
    });
    const answer = await response.json().catch(() => ({}));
    if (response.ok) return answer;
    const error = new Error(answer.error ?? "That didn't work. Try again in a moment.");
    error.status = response.status;
    throw error;
}
