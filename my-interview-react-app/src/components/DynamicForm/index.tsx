import React, { useState, useTransition } from 'react';

const config = [
    { type: 'text', name: 'firstName', label: 'First Name', required: true },
    { type: 'email', name: 'email', label: 'Email', required: true },
    { type: 'checkbox', name: 'subscribe', label: 'Subscribe to newsletter' },
];

// Artificial async submission function (could call server, etc)
async function submitFormData(data: Record<string, any>) {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 1000));
    // Simulate success / failure
    if (!data.firstName) {
        const err = new Error('Validation failed on server: firstName missing');
        throw err;
    }
    return { success: true };
}

// The Action: React 19 supports passing a function to <form action={…}>.
// Keep this exported so the form can use the server-ish action when the runtime supports it.
export async function formAction(formData: FormData) {
    const data = Object.fromEntries(formData as any) as Record<string, any>;
    return await submitFormData(data);
}

const DynamicForm: React.FC = () => {
    /*{firstName: '',subscribe: false,email: ''}*/
    const initialState = config.reduce<Record<string, any>>((acc, field) => {
        acc[field.name] = field.type === 'checkbox' ? false : '';
        return acc;
    }, {});

    const [formData, setFormData] = useState<Record<string, any>>(initialState);
    const [errors, setErrors] = useState<Record<string, string>>({});
    // useTransition gives us a lightweight pending state for async updates.
    const [isPending, startTransition] = useTransition();

    // Handle change
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, type, value, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    // Local validation
    const validate = () => {
        const newErrors: Record<string, string> = {};
        config.forEach((field) => {
            if (field.required) {
                const val = formData[field.name];
                if (
                    (field.type === 'checkbox' && !val) ||
                    (field.type !== 'checkbox' && !String(val).trim())
                ) {
                    newErrors[field.name] = `${field.label} is required`;
                }
            }
        });
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!validate()) return;

        const fd = new FormData();
        for (const key in formData) {
            fd.append(key, String(formData[key]));
        }

        // Use startTransition so React can show pending UI if available.
        startTransition(async () => {
            try {
                const result = await formAction(fd);
                console.log('Submission result:', result);
                setFormData(initialState);
                setErrors({});
                // Small UX: show a success message
                window.alert('Form submitted successfully!');
            } catch (error: any) {
                console.error('Submission error:', error);
                setErrors({ _form: error?.message ?? String(error) });
            }
        });
    };

    // Prefer React 19 form status when available. As a safe fallback use useTransition's isPending.
    const pending = isPending;

    return (
        <form onSubmit={handleSubmit} /* action expects string in DOM types; React 19 runtimes accept functions */ action={formAction as any}>
            {errors._form && (
                <div style={{ color: 'red', marginBottom: '1rem' }}>{errors._form}</div>
            )}

            {config.map((field) => {
                const value = formData[field.name];
                return (
                    <div key={field.name} style={{ marginBottom: '1rem' }}>
                        <label>
                            {field.label}
                            {field.required && <span style={{ color: 'red' }}> *</span>}
                        </label>
                        {field.type === 'text' || field.type === 'email' ? (
                            <input
                                type={field.type}
                                name={field.name}
                                value={value}
                                onChange={handleChange}
                                style={{ display: 'block', marginTop: '0.5rem', padding: '0.5rem' }}
                                disabled={pending}
                            />
                        ) : field.type === 'checkbox' ? (
                            <input
                                type="checkbox"
                                name={field.name}
                                checked={value}
                                onChange={handleChange}
                                style={{ marginLeft: '0.5rem' }}
                                disabled={pending}
                            />
                        ) : null}
                        {errors[field.name] && (
                            <div style={{ color: 'red', marginTop: '0.25rem' }}>{errors[field.name]}</div>
                        )}
                    </div>
                );
            })}

            <button type="submit" disabled={pending} style={{ padding: '0.5rem 1rem' }}>
                {pending ? 'Submitting…' : 'Submit'}
            </button>
        </form>
    );
};

export default DynamicForm;