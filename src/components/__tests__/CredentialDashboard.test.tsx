import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { CredentialDashboard } from '../CredentialDashboard';
import { makeStore } from '../../store';
import { ApiError, fetchCredentials } from '../../api/credentialsApi';
import type { Credential } from '../../types';

jest.mock('../../api/credentialsApi', () => {
  const actual = jest.requireActual('../../api/credentialsApi');
  return { ...actual, fetchCredentials: jest.fn() };
});
const mockFetch = fetchCredentials as jest.MockedFunction<typeof fetchCredentials>;

const sample: Credential[] = [
  {
    id: 'a1',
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
    id: 'p1',
    type: 'PAN',
    title: 'PAN Card (Mock)',
    issuer: 'Income Tax Dept. Sandbox',
    holderName: 'Viswa',
    issuedOn: '2016-09-30',
    expiresOn: null,
    status: 'ACTIVE',
    sensitive: { label: 'PAN', value: 'ABCDE1234F' },
  },
];

function renderDashboard() {
  const store = makeStore();
  render(
    <Provider store={store}>
      <CredentialDashboard />
    </Provider>,
  );
  return store;
}

describe('CredentialDashboard', () => {
  afterEach(() => mockFetch.mockReset());

  it('shows the loading state, then a list of credentials', async () => {
    mockFetch.mockResolvedValue({ credentials: sample, source: 'network', cachedAt: null });
    renderDashboard();

    expect(screen.getByText(/loading your credentials/i)).toBeInTheDocument();

    const list = await screen.findByRole('list', { name: /your credentials/i });
    expect(within(list).getAllByRole('article')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Aadhaar (Mock)' })).toBeInTheDocument();
    expect(screen.getByText('XXXX-XXXX-1234')).toBeInTheDocument();
    expect(screen.queryByText('9876-5432-1234')).not.toBeInTheDocument();
  });

  it('shows the empty state when the user has no credentials', async () => {
    mockFetch.mockResolvedValue({ credentials: [], source: 'network', cachedAt: null });
    renderDashboard();

    expect(await screen.findByRole('heading', { name: /no credentials yet/i })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: /your credentials/i })).not.toBeInTheDocument();
  });

   it('tells the user when data came from the offline cache', async () => {
    mockFetch.mockResolvedValue({ credentials: sample, source: 'cache', cachedAt: '2026-11-20T10:30:00.000Z' });
    renderDashboard();

    expect(await screen.findByText(/showing saved data/i)).toBeInTheDocument();
  });


  it('shows the error state and recovers when Try again succeeds', async () => {
    mockFetch.mockRejectedValueOnce(new ApiError('The credential service is temporarily unavailable.', 500));
    renderDashboard();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/couldnt load your credentials/i);
    expect(alert).toHaveTextContent('The credential service is temporarily unavailable.');

    mockFetch.mockResolvedValueOnce({ credentials: sample, source: 'network', cachedAt: null });
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(await screen.findByRole('list', { name: /your credentials/i })).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
