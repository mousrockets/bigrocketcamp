import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sounds } from '../../lib/sounds';
import { SoundMedal } from './sound-badge';

test('every earned medal animates its own artwork and locked medals stay still', () => {
  for (const { id } of sounds) {
    const medal = render(<SoundMedal sound={id} take={0} />);
    expect(medal.container.querySelector('.badge-motion i')).toBeTruthy();
    expect(medal.container.querySelector('img')).toHaveAttribute('src', `/badges/${id}.png`);
    medal.rerender(<SoundMedal sound={id} take={1} locked />);
    expect(medal.container.querySelector('.badge-motion')).toBeNull();
    medal.unmount();
  }
});
