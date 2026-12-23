import { useState } from 'react';
import { callApi } from '@/lib/api';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Group, Input } from '../ui/fields';

/** Both directions of the iPhone sync, set up by each tech on their own phone. */
const PhoneSheet = () => {
    const { data, close, refresh } = useSalonContext();
    const { me } = data;
    const [url, setUrl] = useState('');
    const [message, setMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const feed = `${window.location.host}/calendar/${me.calendarToken}.ics`;

    const save = async (nextUrl) => {
        setIsSaving(true);
        setMessage('Checking your calendar');
        try {
            const { count } = await callApi('/api/my-calendar', { url: nextUrl });
            const found = count === 1 ? '1 busy time' : `${count} busy times`;
            setMessage(nextUrl ? `Connected. Found ${found} in the next 60 days.` : 'Disconnected. Your phone no longer blocks time here.');
            setUrl('');
            await refresh(true);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Sheet title='My iPhone calendar' onClose={close} message={message}>
            <Group label='See my bookings on my iPhone'>
                <p>Tap the button, then tap Subscribe. New, moved and cancelled bookings update by themselves.</p>
                <a href={`webcal://${feed}`} className='mt-2 flex min-h-11 items-center justify-center rounded-lg bg-rose px-4 font-semibold text-white'>
                    Add to iPhone calendar
                </a>
                <p className='mt-2 text-small text-soft'>
                    iPhone checks for changes on its own schedule, so it can run behind. For last-minute changes, look here. Keep this calendar link to
                    yourself.
                </p>
            </Group>
            {/* Optional, so it stays folded away until someone wants it. */}
            <details open={Boolean(me.phoneCalendarUrl)}>
                <summary className='min-h-11 cursor-pointer font-semibold leading-[44px]'>Also block my time off here (optional)</summary>
                {me.phoneCalendarUrl ? (
                    <>
                        <p>{me.phoneCalendarError ?? 'Connected. Anything you add to that calendar blocks your time here, within about 10 minutes of your iPhone sharing it.'}</p>
                        <Button className='mt-2 w-full' disabled={isSaving} onClick={() => save('')}>
                            Disconnect
                        </Button>
                    </>
                ) : (
                    <>
                        <ol className='list-decimal pl-6'>
                            <li>In the iPhone Calendar app, tap Calendars, then Add Calendar. Name it Time off and keep the account on iCloud.</li>
                            <li>Tap the info button next to Time off, turn on Public Calendar, then tap Share Link and Copy.</li>
                            <li>Paste the link here.</li>
                        </ol>
                        <p className='mt-2'>Anyone with that link can see that calendar, so use a new one, not your main one. The salon only sees &quot;Personal time&quot;.</p>
                        <div className='mt-4'>
                            <Field label='Calendar link'>
                                <Input value={url} placeholder='webcal://' autoCapitalize='off' autoCorrect='off' spellCheck={false} onChange={(e) => setUrl(e.target.value)} />
                            </Field>
                        </div>
                        <Button className='mt-2 w-full' disabled={isSaving || !url.trim()} onClick={() => save(url.trim())}>
                            Connect
                        </Button>
                    </>
                )}
            </details>
        </Sheet>
    );
};

export default PhoneSheet;
