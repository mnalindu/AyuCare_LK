import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PatientSelect, DoctorSelect } from '@/features/appointments/components/selectors';
import { demoDoctors, demoPatients } from '@/lib/demo/appointments';
describe('Appointment selectors', () => {
  it('searches patients and emits the selected patient ID', () => {
    const change = vi.fn(); render(<PatientSelect patients={demoPatients} value="" onChange={change} />);
    fireEvent.change(screen.getByLabelText('Search patients'), { target: { value: 'Patient 12' } });
    expect(screen.getAllByRole('option')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText(/Patient \*/i), { target: { value: demoPatients[11].patientId } });
    expect(change).toHaveBeenCalledWith(demoPatients[11].patientId);
  });
  it('prevents booking unavailable doctors', () => {
    render(<DoctorSelect doctors={demoDoctors} value="" onChange={vi.fn()} availableOnly />);
    expect(screen.getByRole('option', { name: /Maya/ })).toBeDisabled();
  });
  it('shows loading and empty selections accessibly', () => {
    const { rerender } = render(<PatientSelect patients={[]} value="" onChange={vi.fn()} loading />);
    expect(screen.getByRole('combobox')).toBeDisabled();
    rerender(<PatientSelect patients={[]} value="" onChange={vi.fn()} />);
    expect(screen.getByText('No matching options.')).toBeInTheDocument();
  });
});
