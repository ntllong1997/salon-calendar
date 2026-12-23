'use client';

import { useCheckIn } from '@/hooks/useCheckIn';
import { useJoinLink } from '@/hooks/useJoinLink';
import Button from '../ui/Button';
import Choice from '../ui/Choice';
import CheckedIn from './CheckedIn';

/** What customers see on the tablet by the door: name, services, done. */
const CheckInScreen = ({ salonName, services }) => {
    const { form, update, toggleService, send, reset, message, isSending, done } = useCheckIn();
    useJoinLink('checkin');

    if (done) return <CheckedIn name={done.name} ahead={done.ahead} onDone={reset} />;

    const handleSubmit = (event) => {
        event.preventDefault();
        send();
    };
    return (
        <form noValidate onSubmit={handleSubmit} className='mx-auto flex min-h-dvh max-w-3xl flex-col p-4 sm:p-8'>
            <p className='font-semibold text-soft'>{salonName}</p>
            <h1 className='text-big font-semibold'>
                <span className='gold-text'>Welcome</span>
            </h1>
            <label className='mt-8 block'>
                <span className='text-title font-semibold'>Your name</span>
                <input
                    className='mt-4 h-16 w-full rounded-lg border-2 border-line bg-panel px-4 text-title'
                    value={form.name}
                    maxLength={40}
                    autoComplete='off'
                    autoCapitalize='words'
                    autoCorrect='off'
                    spellCheck={false}
                    enterKeyHint='done'
                    onChange={(e) => update({ name: e.target.value })}
                />
            </label>
            <fieldset className='mt-8 min-w-0'>
                <legend className='text-title font-semibold'>What are you getting today?</legend>
                <div className='mt-4 grid gap-4 sm:grid-cols-2'>
                    {services.map((s) => (
                        <Choice key={s.id} label={s.name} className='min-h-16 text-title' isOn={form.serviceIds.includes(s.id)} onClick={() => toggleService(s.id)} />
                    ))}
                </div>
                {!services.length && <p>Please see the front desk to check in.</p>}
            </fieldset>
            <div className='sticky bottom-0 -mx-4 mt-auto bg-black px-4 pb-4 pt-4 sm:-mx-8 sm:px-8'>
                <p role='alert' className='mb-2 min-h-6'>
                    {message}
                </p>
                <Button type='submit' tone='go' className='min-h-16 w-full text-title' disabled={isSending || !services.length}>
                    {isSending ? 'Checking in' : 'Check in'}
                </Button>
            </div>
        </form>
    );
};

export default CheckInScreen;
