import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home';

describe('HomePage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the Banco Demo public landing page', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();

    const heading = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(heading.textContent).toContain('decisión financiera');
    expect(fixture.nativeElement.textContent).toContain('marca ficticia');
    expect(fixture.nativeElement.querySelector('.assistant-chat-link')?.getAttribute('href')).toBe('/chat');
  });

  it('toggles the responsive navigation menu', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.menu-toggle') as HTMLButtonElement;
    const navigation = fixture.nativeElement.querySelector('#primary-navigation') as HTMLElement;

    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(navigation.classList.contains('is-open')).toBe(true);
  });
});
