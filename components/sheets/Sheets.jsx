import { useSalonContext } from '../SalonContext';
import CheckinSheet from './CheckinSheet';
import CustomerSheet from './CustomerSheet';
import DetailsSheet from './DetailsSheet';
import MenuSheet from './MenuSheet';
import PeopleSheet from './PeopleSheet';
import PersonSheet from './PersonSheet';
import PhoneSheet from './PhoneSheet';
import SettingsSheet from './SettingsSheet';
import TechSheet from './TechSheet';

const KINDS = {
    checkin: CheckinSheet,
    customer: CustomerSheet,
    details: DetailsSheet,
    menu: MenuSheet,
    people: PeopleSheet,
    person: PersonSheet,
    phone: PhoneSheet,
    settings: SettingsSheet,
    tech: TechSheet,
};
// The server checks permission on every save too; this only hides the screens.
const NEEDS = { checkin: 'canEdit', customer: 'canEdit', people: 'isOwner', person: 'isOwner', settings: 'isOwner' };

const Sheets = ({ sheet }) => {
    const context = useSalonContext();
    const Kind = KINDS[sheet.kind];
    if (NEEDS[sheet.kind] && !context[NEEDS[sheet.kind]]) return null;
    return <Kind id={sheet.id} preset={sheet.preset} />;
};

export default Sheets;
