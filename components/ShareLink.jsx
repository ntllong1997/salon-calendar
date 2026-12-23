import { useState } from 'react';
import Button from './ui/Button';

/** A new private link, with buttons to send it. Shown once: only a hash is kept. */
const ShareLink = ({ token, name }) => {
    const [note, setNote] = useState('');
    const url = `${window.location.origin}/#k=${token}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setNote('Link copied');
        } catch {
            setNote('Press and hold the link to copy it.');
        }
    };
    const handleShare = async () => {
        try {
            await navigator.share({ text: `${name}, this is your private link to the salon calendar. Don't share it.`, url });
        } catch {
            /* closed the share menu */
        }
    };
    const canShare = typeof navigator.share === 'function';

    return (
        <div className='grid gap-2'>
            <p className='break-all rounded-lg bg-shade p-2'>{url}</p>
            <div className='flex flex-wrap gap-2'>
                {canShare && (
                    <Button tone='go' onClick={handleShare}>
                        Send link
                    </Button>
                )}
                <Button onClick={handleCopy}>Copy link</Button>
            </div>
            <p role='status'>{note}</p>
        </div>
    );
};

export default ShareLink;
