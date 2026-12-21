import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { HealthcareOrbitAnimation } from '@/components/auth/HealthcareOrbitAnimation';

describe('Healthcare orbit', () => {
  it('keeps the hospital outside the six-stage animated ring and supports pause/resume', () => {
    const { container } = render(<HealthcareOrbitAnimation />);
    expect(screen.getByRole('img', { name: /stationary hospital/i })).toBeInTheDocument();
    expect(container.querySelectorAll('.orbit-icon')).toHaveLength(6);
    expect(container.querySelector('.orbit-ring .orbit-hospital')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Pause animation' }));
    expect(container.querySelector('.healthcare-orbit')).toHaveAttribute('data-paused', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Resume animation' }));
    expect(container.querySelector('.healthcare-orbit')).toHaveAttribute('data-paused', 'false');
  });
});
