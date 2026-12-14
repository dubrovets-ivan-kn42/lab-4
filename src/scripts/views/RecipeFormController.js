const DRAFT_STORAGE_KEY = 'forkcraft:composer-draft';

const FIELD_MESSAGES = {
  dishTitle: {
    valueMissing: 'Enter a recipe title (3 to 70 characters).',
    tooShort: 'Recipe title must contain at least 3 characters.',
  },
  authorEmail: {
    valueMissing: 'Provide your chef contact email.',
    typeMismatch: 'Enter a valid email address such as chef@example.com.',
  },
  prepMinutes: {
    valueMissing: 'Specify total preparation time in minutes.',
    rangeUnderflow: 'Preparation time must be at least 5 minutes.',
    rangeOverflow: 'Preparation time cannot exceed 180 minutes.',
  },
  sourceUrl: {
    valueMissing: 'Provide an https:// inspiration or photo URL.',
    typeMismatch: 'Enter a complete URL starting with https://.',
    patternMismatch: 'URL must use secure https:// protocol.',
  },
  cuisineChoice: {
    valueMissing: 'Select a cuisine category from the list.',
  },
  ingredientsList: {
    valueMissing: 'Write key ingredients and cooking instructions.',
    tooShort: 'Include at least 15 characters of ingredients and notes.',
  },
};

export class RecipeFormController {
  constructor(formNode, repository) {
    this.formNode = formNode;
    this.repository = repository;
    this.msgNode = formNode ? formNode.querySelector('[data-form-msg]') : null;
  }

  mount() {
    if (!this.formNode) {
      return;
    }

    this.restoreDraft();

    const controls = this.getControls();
    controls.forEach((field) => {
      field.addEventListener('blur', () => this.validateSingleField(field));
      field.addEventListener('input', () => {
        if (field.getAttribute('aria-invalid') === 'true') {
          this.validateSingleField(field);
        }
        this.persistDraft();
      });
    });

    this.formNode.addEventListener('reset', () => {
      window.setTimeout(() => {
        this.clearErrors();
        this.clearDraft();
        this.setBanner('Draft cleared.', false);
      }, 0);
    });

    this.formNode.addEventListener('submit', (event) => {
      event.preventDefault();
      this.handleSubmit();
    });
  }

  getControls() {
    return Array.from(this.formNode.querySelectorAll('input, select, textarea'));
  }

  resolveErrorMessage(field) {
    const validity = field.validity;
    if (validity.valid) {
      return '';
    }

    const rules = FIELD_MESSAGES[field.name] || {};
    const checks = [
      'valueMissing',
      'typeMismatch',
      'patternMismatch',
      'tooShort',
      'rangeUnderflow',
      'rangeOverflow',
    ];

    for (const key of checks) {
      if (validity[key] && rules[key]) {
        return rules[key];
      }
    }

    return 'Check this field and try again.';
  }

  validateSingleField(field) {
    const errText = this.resolveErrorMessage(field);
    const errSlot = this.formNode.querySelector(`[data-err-for="${field.name}"]`);

    if (errText) {
      field.setAttribute('aria-invalid', 'true');
      if (errSlot) {
        errSlot.textContent = errText;
      }
      return false;
    }

    field.removeAttribute('aria-invalid');
    if (errSlot) {
      errSlot.textContent = '';
    }
    return true;
  }

  clearErrors() {
    this.getControls().forEach((field) => {
      field.removeAttribute('aria-invalid');
      const slot = this.formNode.querySelector(`[data-err-for="${field.name}"]`);
      if (slot) {
        slot.textContent = '';
      }
    });
  }

  setBanner(text, isError = false) {
    if (!this.msgNode) {
      return;
    }
    this.msgNode.textContent = text;
    this.msgNode.classList.toggle('chef-form__msg--err', isError);
  }

  persistDraft() {
    const snapshot = {};
    this.getControls().forEach((field) => {
      if (field.name) {
        snapshot[field.name] = field.value;
      }
    });
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }

  restoreDraft() {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const saved = JSON.parse(raw);
      let restoredAny = false;
      this.getControls().forEach((field) => {
        if (field.name && typeof saved[field.name] === 'string' && saved[field.name].length > 0) {
          field.value = saved[field.name];
          restoredAny = true;
        }
      });
      if (restoredAny) {
        this.setBanner('Saved draft restored.', false);
      }
    } catch {
      // Ignore malformed draft
    }
  }

  clearDraft() {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
  }

  async handleSubmit() {
    const controls = this.getControls();
    let firstInvalid = null;

    controls.forEach((field) => {
      const ok = this.validateSingleField(field);
      if (!ok && !firstInvalid) {
        firstInvalid = field;
      }
    });

    if (firstInvalid) {
      this.setBanner('Fix the highlighted fields before publishing.', true);
      firstInvalid.focus();
      return;
    }

    const submitBtn = this.formNode.querySelector('[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
    }
    this.setBanner('Publishing your recipe to ForkCraft Kitchen...', false);

    const payload = {
      dishTitle: this.formNode.elements.dishTitle.value.trim(),
      authorEmail: this.formNode.elements.authorEmail.value.trim(),
      prepMinutes: Number(this.formNode.elements.prepMinutes.value),
      sourceUrl: this.formNode.elements.sourceUrl.value.trim(),
      cuisineChoice: this.formNode.elements.cuisineChoice.value,
      ingredientsList: this.formNode.elements.ingredientsList.value.trim(),
    };

    try {
      const created = await this.repository.createSubmission(payload);
      this.formNode.reset();
      this.clearErrors();
      this.clearDraft();
      this.setBanner(
        `Recipe "${created.dishTitle}" published (#${created.id}).`,
        false,
      );
    } catch (err) {
      this.setBanner(err.message || 'Could not submit recipe right now.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
      }
    }
  }
}
