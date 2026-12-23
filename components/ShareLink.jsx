import { useState } from 'react';
import Button from './ui/Button';

/** A private link, with buttons to send it. `message` goes along when it's shared. */
const ShareLink = ({ url, message }) => {
    const [note, setNote] = useState('');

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
            await navigator.share({ text: message, url });
        } catch {
            /* closed the share menu */
        }
    };
    const canShare = typeof navigator.share === 'function';

    return (
        <div className='grid gap-2'>
            <p className='break-all rounded-lg bg-black p-2'>{url}</p>
            <div className='flex flex-wrap gap-2'>
                {canShare && (
                    <Button tone='go' onClick={handleShare}>
                        Send link
                    </Button>
                )}
                <Button tone={canShare ? 'plain' : 'go'} onClick={handleCopy}>
                    Copy link
                </Button>
            </div>
            <p role='status'>{note}</p>
        </div>
    );
};

export default ShareLink;
