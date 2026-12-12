import { createLogger, getLogLevel, setLogLevel, setLogSink, type LogEntry } from '@/service/logger';

describe('logger', () => {
  const level = getLogLevel();
  let entries: LogEntry[];

  beforeEach(() => {
    entries = [];
    setLogSink((entry) => entries.push(entry));
  });
  afterEach(() => {
    setLogLevel(level);
    setLogSink(() => {});
  });

  it('writes scoped entries with context', () => {
    setLogLevel('debug');
    createLogger('app').child('orders').info('placed', { id: 1 });
    expect(entries).toEqual([expect.objectContaining({ level: 'info', scope: 'app/orders', message: 'placed', context: { id: 1 } })]);
  });

  it('drops entries below the minimum level', () => {
    setLogLevel('warn');
    const log = createLogger('x');
    log.debug('a');
    log.info('b');
    log.warn('c');
    log.error('d');
    expect(entries.map((e) => e.message)).toEqual(['c', 'd']);
  });
});
