import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Last line of defence for unexpected render/runtime errors (for example a
 * failed IndexedDB read on iOS). Without this a single exception unmounts the
 * whole React tree and leaves a blank white page.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('فزعة أخوك: خطأ غير متوقع في التطبيق', error, info);
  }

  private retry = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        dir="rtl"
        role="alert"
        style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          padding: '32px 20px',
          textAlign: 'center',
          background: '#FFF8EF',
          color: '#3B2A1E',
          fontFamily: 'Tajawal, Cairo, system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ fontSize: 42 }} aria-hidden>
          🍲
        </div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>تعذّر فتح الصفحة</h1>
        <p style={{ margin: 0, maxWidth: 420, lineHeight: 1.8, color: '#7A6352' }}>
          صار خطأ غير متوقع أثناء تحميل الواجهة. وصفاتك وملاحظاتك وبياناتك محفوظة على جهازك ولم تُمس.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6 }}>
          <button
            type="button"
            onClick={this.retry}
            style={{
              minHeight: 46,
              padding: '0 22px',
              border: 0,
              borderRadius: 16,
              background: '#70452E',
              color: '#FFF8EF',
              fontSize: 15,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            إعادة المحاولة
          </button>
          <a
            href="/"
            style={{
              minHeight: 46,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 22px',
              borderRadius: 16,
              border: '1px solid #E2D3C3',
              background: '#FFFFFF',
              color: '#3B2A1E',
              fontSize: 15,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            العودة للرئيسية
          </a>
        </div>
      </div>
    );
  }
}
