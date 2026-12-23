/** What can happen to a job, as one-tap actions. Each one can be undone. */
export const useJobActions = ({ data, clock, act, close }, job) => {
    const name = job.name || 'Guest';
    const change = (text, patch) => {
        act(text, [{ table: 'jobs', id: job.id, patch }]);
        close();
    };
    return {
        start: (personId) =>
            change(`${name} started with ${data.people[personId].name}`, {
                personId,
                requested: job.requested && job.personId === personId,
                status: 'working',
                beganMin: clock.min,
                startMin: job.startMin ?? clock.min,
            }),
        finish: () => change(`${name} finished`, { status: 'done', endedMin: Math.max(clock.min, job.beganMin + 1) }),
        addTime: () => change('10 minutes added', { mins: Math.max(job.mins, clock.min - job.beganMin) + 10 }),
        // Back to where it was before Start was tapped.
        unstart: () =>
            change(
                'Moved back',
                job.kind === 'walk'
                    ? { status: 'waiting', beganMin: null, startMin: null, arrivedMin: job.arrivedMin ?? job.beganMin, personId: job.requested ? job.personId : null }
                    : { status: 'booked', beganMin: null }
            ),
        unfinish: () => change('Back in the chair', { status: 'working', endedMin: null }),
        remove: () => change(`${name} removed`, { status: 'gone' }),
    };
};
