export type CredentialType = 'AADHAAR' | 'EKYC' | 'PAN' | 'DRIVING_LICENCE' | 'VOTER_ID';

export type CredentialStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED';

export interface Credential {
    id: string;
    type: CredentialType;
    title: string;
    issuer: string;
    holderName: string;
    issuedOn: string; // ISO date
    expiresOn: string | null; // ISO date, null = never expires
    status: CredentialStatus;
    /** The one sensitive value on the credential, rendered through SecureDataMask. */
    sensitive: {
        label: string;
        value: string;
    };
}