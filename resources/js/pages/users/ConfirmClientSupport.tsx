import { Head, useForm } from '@inertiajs/react'

export default function ConfirmClientSupport({ agreeClientSupport }) {

    const { data, setData, post, processing, errors } = useForm({
        confirmClientSupport: agreeClientSupport
    })

    const handleSubmit = (e) => {
        e.preventDefault()
        post(route('confirm.client.support.submit'))
    }

    return (
        <>
            <Head title="Confirm Client Support" />

            <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
                <div className="bg-white shadow-xl rounded-2xl p-8 max-w-md w-full">

                    <h1 className="text-2xl font-bold mb-4 text-center">
                        Client Support Confirmation
                    </h1>

                    <p className="text-gray-600 mb-6 text-center">
                        Please confirm that you agree to provide proper client support
                        before proceeding further in the system.
                    </p>

                    <form onSubmit={handleSubmit}>

                        <div className="flex items-center mb-4">
                            <input
                                type="checkbox"
                                className="mr-2"
                                checked={data.confirmClientSupport}
                                onChange={(e) =>
                                    setData('confirmClientSupport', e.target.checked)
                                }
                            />
                            <label>
                                I confirm that I will provide proper client support
                            </label>
                        </div>

                        {errors.confirmClientSupport && (
                            <p className="text-red-500 text-sm mb-4">
                                {errors.confirmClientSupport}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
                        >
                            {processing ? "Submitting..." : "I Agree & Continue"}
                        </button>

                    </form>

                </div>
            </div>
        </>
    )
}
