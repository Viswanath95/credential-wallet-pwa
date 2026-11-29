import type { Credential, CredentialStatus, CredentialType } from '../types';

const TYPE_LABEL: Record<CredentialType, string> = {
    AADHAAR: 'Identity',
    EKYC: 'eKYC',
    PAN: 'Tax',
    DRIVING_LICENCE: 'Licence',
    VOTER_ID: 'Voter',
};

const STATUS_LABEL: Record<CredentialStatus, string> = {
    ACTIVE: 'Active',
    EXPIRED: 'Expired',
    REVOKED: 'Revoked',
};

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const formatDate = (iso: string) => dateFormat.format(new Date(iso));

export function CredentialCard({ credential }: { credential: Credential }) {
    const { id, type, title, issuer, holderName, issuedOn, expiresOn, status, sensitive } = credential;
    const headingId = `${id}-title`;

    return(
        <article className={`card card--${type.toLowerCase()}`} aria-labelledby={headingId}>
            <header className="card__header">
                <span className="card__type">{TYPE_LABEL[type]}</span>
                <span className={`card__status card__status--${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
            </header>

            <h3 id={headingId} className="card__title">{title}</h3>
            <p className="card__issuer">Issued by {issuer}</p>

            <dl className="card__meta">
                <div>
                    <dt>Holder</dt>
                    <dd>{holderName}</dd>
                </div>
                <div>
                    <dt>Issued</dt>
                    <dd><time dateTime={issuedOn}>{formatDate(issuedOn)}</time></dd>
                </div>
                <div>
                    <dt>Valid until</dt>
                    <dd>{expiresOn ? <time dateTime={expiresOn}>{formatDate(expiresOn)}</time> : 'No expiry'}</dd>
                </div>
            </dl>
            {/* TEMPORARY - Step 9 replaces this with <SecureDataMask /> */}
            <p>
                {sensitive.label} : {sensitive.value}
            </p>
        </article>
    );
}