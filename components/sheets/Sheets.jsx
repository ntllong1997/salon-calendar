import { useSalonContext } from '../SalonContext';
import BookingSheet from './BookingSheet';
import JobSheet from './JobSheet';
import MenuSheet from './MenuSheet';
import PeopleSheet from './PeopleSheet';
import PersonSheet from './PersonSheet';
import PhoneSheet from './PhoneSheet';
import SettingsSheet from './SettingsSheet';
import TechSheet from './TechSheet';
import WaitingSheet from './WaitingSheet';
import WalkInSheet from './WalkInSheet';

const KINDS = {
    booking: BookingSheet,
    job: JobSheet,
    menu: MenuSheet,
    people: PeopleSheet,
    person: PersonSheet,
    phone: PhoneSheet,
    settings: SettingsSheet,
    tech: TechSheet,
    waiting: WaitingSheet,
    walkin: WalkInSheet,
};
// The server checks permission on every save too; this only hides the screens.
const NEEDS = { booking: 'canEdit', tech: 'canEdit', waiting: 'canEdit', walkin: 'canEdit', people: 'isOwner', person: 'isOwner', settings: 'isOwner' };

const Sheets = ({ sheet }) => {
    const context = useSalonContext();
    const Kind = KINDS[sheet.kind];
    if (NEEDS[sheet.kind] && !context[NEEDS[sheet.kind]]) return null;
    return <Kind id={sheet.id} preset={sheet.preset} />;
};

export default Sheets;
