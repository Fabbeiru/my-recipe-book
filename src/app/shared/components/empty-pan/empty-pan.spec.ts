import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { EmptyPanComponent } from './empty-pan';

describe('EmptyPanComponent', () => {
  let fixture: ComponentFixture<EmptyPanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyPanComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EmptyPanComponent);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
