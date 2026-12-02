import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { adventPosterDoor, maxAdventPosterBytes } from '../../lib/advent-calendar';
import { useClub } from '../club';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { uploadAdventPoster } from '../writes';
import { AdminsOnly, Note, SettingsCard, SettingsPage } from './parts';

const title = 'Importer les affiches de Noël';

export function AdventImport() {
  const { me } = useClub();
  return me.role === 'admin' ? <AdventImportForm /> : <AdminsOnly title={title} />;
}

function AdventImportForm() {
  const [files, setFiles] = useState<File[]>([]);
  const [imported, setImported] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const pending = files.filter((file) => !imported.includes(file.name));
  const upload = useMutation({
    mutationFn: async (batch: File[]) => {
      setErrors([]);
      for (const file of batch) {
        try {
          await uploadAdventPoster(file);
          setImported((previous) => [...previous, file.name]);
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Import impossible.';
          setErrors((previous) => [...previous, `${file.name} · ${message}`]);
        }
      }
    },
  });

  function choose(selected: File[]) {
    const unique = new Map<string, File>();
    const rejected: string[] = [];
    for (const file of selected) {
      if (!adventPosterDoor(file.name) || file.size === 0 || file.size > maxAdventPosterBytes) {
        rejected.push(`${file.name} · Choisis un PNG nommé jour_01.png à jour_24.png de 5 Mo maximum.`);
      } else if (unique.has(file.name)) {
        rejected.push(`${file.name} · Fichier en double dans la sélection.`);
      } else {
        unique.set(file.name, file);
      }
    }
    setFiles([...unique.values()]);
    setImported([]);
    setErrors(rejected);
  }

  return (
    <SettingsPage kicker="Calendrier de l’Avent" title={title}>
      <SettingsCard className="gap-4 p-4">
        <Note>Décompresse ton ZIP, puis sélectionne les PNG. Une nouvelle image remplace celle de la même case.</Note>
        <Input
          type="file"
          accept="image/png,.png"
          aria-label="Affiches de Noël"
          multiple
          disabled={upload.isPending}
          onChange={(event) => {
            choose(Array.from(event.currentTarget.files ?? []));
            event.currentTarget.value = '';
          }}
        />
        <Button disabled={!pending.length || upload.isPending} onClick={() => upload.mutate(pending)}>
          {upload.isPending ? 'Import en cours…' : 'Importer les affiches'}
        </Button>
        <p role="status">
          {imported.length} / {files.length} affiches importées
        </p>
        {errors.length > 0 && (
          <ul className="text-destructive" aria-label="Erreurs d’import">
            {[...new Set(errors)].map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}
      </SettingsCard>
    </SettingsPage>
  );
}
