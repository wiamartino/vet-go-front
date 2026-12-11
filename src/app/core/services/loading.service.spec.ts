import { Subject, throwError, of } from 'rxjs';
import { LoadingService } from './loading.service';

describe('LoadingService.track', () => {
  let service: LoadingService;

  beforeEach(() => service = new LoadingService());

  it('only sets the flag once subscribed, and clears it on completion', () => {
    const source$ = new Subject<number>();
    const tracked$ = source$.pipe(service.track('k'));
    expect(service.isLoading('k')).toBeFalse();

    tracked$.subscribe();
    expect(service.isLoading('k')).toBeTrue();

    source$.next(1);
    source$.complete();
    expect(service.isLoading('k')).toBeFalse();
  });

  it('clears the flag when the source errors', () => {
    throwError(() => new Error('boom')).pipe(service.track('k')).subscribe({ error: () => {} });
    expect(service.isLoading('k')).toBeFalse();
  });

  it('clears the flag when the subscriber unsubscribes', () => {
    const sub = new Subject<void>().pipe(service.track('k')).subscribe();
    expect(service.isLoading('k')).toBeTrue();
    sub.unsubscribe();
    expect(service.isLoading('k')).toBeFalse();
  });

  it('works for synchronous (cached) sources', () => {
    of(1).pipe(service.track('k')).subscribe();
    expect(service.isLoading('k')).toBeFalse();
  });
});
