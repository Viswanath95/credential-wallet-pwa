import type { Credential } from "../src/types.ts";

// ALL DATA BELOW IS FAKE. Numbers are made up for the Sandbox demo.
export const mockCredentials: Credential[] = [
  {
    id: 'cred-aadhaar-001',
    type: 'AADHAAR',
    title: 'Aadhaar (Mock)',
    issuer: 'UIDAI Sandbox',
    holderName: 'Viswa',
    issuedOn: '2019-04-12',
    expiresOn: null,
    status: 'ACTIVE',
    sensitive: { label: 'Aadhaar number', value: '9876-5432-1234' },
  },
  {
    id: 'cred-ekyc-002',
    type: 'EKYC',
    title: 'eKYC Profile',
    issuer: 'UIDAI Sandbox eKYC',
    holderName: 'Viswa',
    issuedOn: '2025-01-08',
    expiresOn: '2027-01-08',
    status: 'ACTIVE',
    sensitive: { label: 'eKYC reference ID', value: 'EKYC-2025-7781-0042' },
  },
  {
    id: 'cred-pan-003',
    type: 'PAN',
    title: 'PAN Card (Mock)',
    issuer: 'Income Tax Dept. Sandbox',
    holderName: 'Viswa',
    issuedOn: '2016-09-30',
    expiresOn: null,
    status: 'ACTIVE',
    sensitive: { label: 'PAN', value: 'ABCDE1234F' },
  },
  {
    id: 'cred-dl-004',
    type: 'DRIVING_LICENCE',
    title: 'Driving Licence (Mock)',
    issuer: 'Transport Dept. Sandbox',
    holderName: 'Viswa',
    issuedOn: '2014-06-15',
    expiresOn: '2024-06-14',
    status: 'EXPIRED',
    sensitive: { label: 'Licence number', value: 'KA01-2014-0098765' },
  },
];
