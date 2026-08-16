import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RecipeLink } from './recipe-link';

describe('RecipeLink', () => {
  let component: RecipeLink;
  let fixture: ComponentFixture<RecipeLink>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeLink],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeLink);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
