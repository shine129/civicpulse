import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Info,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { CATEGORIES } from '@/lib/constants';
import { createIssue, IMAGE_ACCEPT, uploadIssueImage, validateImageFile } from '@/lib/api';
import { cn, safeErrorMessage } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Form';

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(6, 'Use at least 6 characters so officers can identify the problem.')
    .max(140, 'Keep the title under 140 characters.'),
  description: z
    .string()
    .trim()
    .min(20, 'Please describe the problem in at least 20 characters.')
    .max(4000, 'Descriptions are limited to 4000 characters.'),
  category: z.enum([
    'roads',
    'garbage',
    'water',
    'streetlights',
    'drainage',
    'sanitation',
    'traffic',
    'parks',
  ]),
  location: z
    .string()
    .trim()
    .min(5, 'Add an address, landmark or ward so the crew can find it.')
    .max(200, 'Keep the location under 200 characters.'),
  latitude: z
    .string()
    .optional()
    .refine((value) => !value || (!Number.isNaN(Number(value)) && Number(value) >= -90 && Number(value) <= 90), {
      message: 'Latitude must be between -90 and 90.',
    }),
  longitude: z
    .string()
    .optional()
    .refine(
      (value) => !value || (!Number.isNaN(Number(value)) && Number(value) >= -180 && Number(value) <= 180),
      { message: 'Longitude must be between -180 and 180.' },
    ),
});

type FormValues = z.infer<typeof schema>;

export function ReportIssue() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<'idle' | 'uploading' | 'saving'>('idle');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      category: 'roads',
      location: '',
      latitude: '',
      longitude: '',
    },
  });

  const selectedCategory = watch('category');
  const latitude = watch('latitude');
  const longitude = watch('longitude');
  const watchedTitle = watch('title');
  const watchedDescription = watch('description');
  const watchedLocation = watch('location');

  const detailsDone =
    (watchedTitle?.trim().length ?? 0) >= 6 && (watchedDescription?.trim().length ?? 0) >= 20;
  const locationDone =
    (watchedLocation?.trim().length ?? 0) >= 5 || Boolean(latitude && longitude);
  const photoDone = Boolean(file);
  const completion =
    (detailsDone ? 50 : 0) + (locationDone ? 30 : 0) + (photoDone ? 20 : 0);
  const checkpoints = [
    { label: 'Details', done: detailsDone },
    { label: 'Location', done: locationDone },
    { label: 'Photo', done: photoDone, optional: true },
  ];

  function handleFileChange(nextFile: File | null) {
    setFileError(null);
    if (!nextFile) {
      setFile(null);
      setPreview(null);
      return;
    }
    const validationError = validateImageFile(nextFile);
    if (validationError) {
      setFileError(validationError);
      return;
    }
    setFile(nextFile);
    setPreview(URL.createObjectURL(nextFile));
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error('Location unavailable', 'This browser does not support geolocation.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValue('latitude', position.coords.latitude.toFixed(6), { shouldValidate: true });
        setValue('longitude', position.coords.longitude.toFixed(6), { shouldValidate: true });
        setLocating(false);
        toast.success('Coordinates captured', 'Add a landmark or street name to help the crew.');
      },
      () => {
        setLocating(false);
        toast.error('Could not get your location', 'Allow location access or type the coordinates manually.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function onSubmit(values: FormValues) {
    if (!user) {
      toast.error('Please sign in', 'You need an account to report an issue.');
      navigate('/login');
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl: string | null = null;
      if (file) {
        setSubmitStage('uploading');
        imageUrl = await uploadIssueImage(file, user.id);
      }
      setSubmitStage('saving');
      const issue = await createIssue(
        {
          title: values.title,
          description: values.description,
          category: values.category,
          location: values.location,
          latitude: values.latitude ? Number(values.latitude) : null,
          longitude: values.longitude ? Number(values.longitude) : null,
          image_url: imageUrl,
        },
        user.id,
      );
      toast.success(
        `Report ${issue.reference_number} submitted`,
        'Your complaint is now queued for municipal review. Track it from your dashboard.',
      );
      navigate(`/issues/${issue.id}`);
    } catch (caught) {
      toast.error('Could not submit your report', safeErrorMessage(caught));
    } finally {
      setSubmitting(false);
      setSubmitStage('idle');
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to="/dashboard" className="text-[13px] font-semibold text-brand-700 hover:underline">
            ← Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold text-heading sm:text-3xl">Report a civic issue</h1>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-ink-soft">
            Give officers enough detail to act on the first visit. Your name is shortened publicly to
            protect your privacy.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[12px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" /> Secure submission
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card-surface p-5 sm:p-7">
          <div className="mb-6 border-b border-slate-100 pb-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
                Report progress
              </p>
              <p className="text-[12px] font-semibold text-ink-muted">{completion}% complete</p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 via-teal-400 to-brand-300 transition-[width] duration-500 ease-out-expo"
                style={{ width: `${completion}%` }}
              />
            </div>
            <ol className="mt-3 flex flex-wrap gap-2">
              {checkpoints.map((checkpoint) =>
                <li
                  key={checkpoint.label}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-bold ring-1 ring-inset transition-all duration-300',
                    checkpoint.done
                      ? 'bg-brand-50 text-brand-700 ring-brand-200'
                      : 'bg-slate-50 text-slate-500 ring-slate-200',
                  )}
                >
                  <CheckCircle2
                    className={cn(
                      'h-3.5 w-3.5 transition-opacity duration-300',
                      checkpoint.done ? 'opacity-100' : 'opacity-30',
                    )}
                  />
                  {checkpoint.label}
                  {checkpoint.optional ? (
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      optional
                    </span>
                  ) : null}
                </li>,
              )}
            </ol>
          </div>
          <div className="space-y-5">
            <Field label="Issue title" htmlFor="title" required error={errors.title?.message}>
              <Input
                id="title"
                placeholder="e.g. Large pothole outside Sector 12 market"
                invalid={Boolean(errors.title)}
                maxLength={140}
                {...register('title')}
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Category" htmlFor="category" required error={errors.category?.message}>
                <Select id="category" invalid={Boolean(errors.category)} {...register('category')}>
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Location / address"
                htmlFor="location"
                required
                error={errors.location?.message}
                hint="Street, landmark, ward or area name"
              >
                <Input
                  id="location"
                  placeholder="e.g. Sector 12 market, Ward 4"
                  invalid={Boolean(errors.location)}
                  {...register('location')}
                />
              </Field>
            </div>

            <Field
              label="Detailed description"
              htmlFor="description"
              required
              error={errors.description?.message}
              hint="What is the problem, how long has it been there and who is affected?"
            >
              <Textarea
                id="description"
                rows={6}
                placeholder="Describe the issue, when you first noticed it, and any safety risk it creates…"
                invalid={Boolean(errors.description)}
                maxLength={4000}
                {...register('description')}
              />
            </Field>

            <div className="rounded-xl border border-slate-200 bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-heading">Map coordinates (optional)</p>
                  <p className="text-[12px] text-ink-muted">
                    Coordinates help the field crew locate the exact spot.
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={useCurrentLocation} loading={locating}>
                  <LocateFixed className="h-4 w-4" /> Use my location
                </Button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Latitude" htmlFor="latitude" error={errors.latitude?.message}>
                  <Input id="latitude" placeholder="28.613939" inputMode="decimal" {...register('latitude')} />
                </Field>
                <Field label="Longitude" htmlFor="longitude" error={errors.longitude?.message}>
                  <Input id="longitude" placeholder="77.209021" inputMode="decimal" {...register('longitude')} />
                </Field>
              </div>
              {latitude && longitude ? (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=18/${latitude}/${longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand-700 hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5" /> Preview coordinates on a map
                </a>
              ) : null}
            </div>

            <div>
              <p className="field-label">Photograph (optional)</p>
              <div
                className={cn(
                  'rounded-xl border-2 border-dashed p-4 transition',
                  fileError ? 'border-red-300 bg-red-50/40' : 'border-slate-200 bg-slate-50/60 hover:border-brand-300',
                )}
              >
                {preview ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <img
                      src={preview}
                      alt="Selected issue photograph preview"
                      className="h-28 w-full animate-fade-in rounded-xl object-cover ring-2 ring-brand-200/70 sm:w-40"
                    />
                    <div className="flex-1">
                      <p className="truncate text-[13px] font-semibold text-heading">{file?.name}</p>
                      <p className="text-[12px] text-ink-muted">
                        {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · ${file.type}` : ''}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                          Replace photo
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => handleFileChange(null)}>
                          <X className="h-3.5 w-3.5" /> Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center gap-2 py-4 text-center"
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-card text-brand-600 shadow-sm">
                      <ImagePlus className="h-5 w-5" />
                    </span>
                    <span className="text-[13.5px] font-semibold text-heading">Attach a photograph</span>
                    <span className="text-[12px] text-ink-muted">JPG, PNG or WebP · up to 5 MB</span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT}
                  className="hidden"
                  onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
                />
              </div>
              {fileError ? <p className="mt-1.5 text-[13px] font-medium text-red-600">{fileError}</p> : null}
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5 text-[12px] text-ink-muted">
                <Info className="h-3.5 w-3.5" /> Reporting as {profile?.full_name ?? 'a resident'} ·{' '}
                {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
              <Button type="submit" loading={submitting} size="lg">
                {submitStage === 'uploading'
                  ? 'Uploading photo…'
                  : submitStage === 'saving'
                    ? 'Submitting report…'
                    : 'Submit report'}
              </Button>
            </div>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="card-surface p-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-700">
              <Sparkles className="h-3 w-3" /> Reporting tips
            </span>
            <h2 className="mt-3 text-[15px] font-bold text-heading">Good reports get resolved faster</h2>
            <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-ink-soft">
              {[
                'Stand close enough that the problem is obvious in the photo.',
                'Include a landmark — “opposite the pharmacy” beats “near market”.',
                'Describe the safety risk, not just the damage.',
                'One issue per report keeps the work order focused.',
              ].map((tip) => (
                <li key={tip} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-navy p-5 text-white/80">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-teal-300">
              <Camera className="h-3.5 w-3.5" /> Selected category
            </div>
            {(() => {
              const category = CATEGORIES.find((item) => item.value === selectedCategory) ?? CATEGORIES[0];
              return (
                <div className="mt-3 flex items-start gap-3">
                  <span className={cn('grid h-10 w-10 place-items-center rounded-xl', category.tint)}>
                    <category.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">{category.label}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-white/70">{category.description}</p>
                  </div>
                </div>
              );
            })()}
            <div className="mt-4 rounded-xl bg-white/5 p-3 text-[12px] leading-relaxed text-white/70">
              After submission you receive a reference number such as{' '}
              <span className="font-semibold text-white">CP-001024</span>. Use it in any follow-up with
              the municipal office.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

