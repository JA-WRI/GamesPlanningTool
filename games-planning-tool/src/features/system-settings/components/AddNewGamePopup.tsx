//50% or more AI generated
'use client';

import { useState } from 'react';
import { createGame } from '@/features/system-settings/actions/createGame';
import FormModal, { inputClass } from '@/components/commons/PopForm';

// Focuses an input when it appears after a user action.
const focusOnMount = (el: HTMLInputElement | null) => {
  el?.focus();
};

export default function NewGameModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');

  const reset = () => {
    setName('');
    setCountry('');
    setCity('');
  };

  return (
    <FormModal
      open={open}
      onClose={onClose}
      onReset={reset}
      title="Create a New Game"
      onSubmit={() => createGame({ name, country, city })}
    >
      {({ isPending }) => (
        <>
          <div>
            <label htmlFor="game-name" className="sr-only">
              Game name
            </label>
            <input
              id="game-name"
              required
              ref={focusOnMount}
              className={inputClass}
              placeholder="Enter Game Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isPending}
            />
          </div>

          <div>
            <label htmlFor="game-country" className="sr-only">
              Country
            </label>
            <input
              id="game-country"
              required
              className={inputClass}
              placeholder="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              disabled={isPending}
            />
          </div>

          <div>
            <label htmlFor="game-city" className="sr-only">
              City
            </label>
            <input
              id="game-city"
              required
              className={inputClass}
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              disabled={isPending}
            />
          </div>
        </>
      )}
    </FormModal>
  );
}
