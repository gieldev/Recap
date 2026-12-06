import { Link } from "react-router-dom";

function Create() {
  return (
    <>
      <header className="flex flex-col justify-center gap-1">
        <h1 className="text-2xl font-bold">Create</h1>
        <p className="text-text-secondary text-md">
          Select a format for your study materials.
        </p>
      </header>

      <div className="w-full h-full flex">
        <div className="w-full h-full flex flex-col gap-4 lg:flex-row">
          <Link
            className="w-full h-full flex px-4 py-6 gap-2 bg-neutral-bg border border-border rounded-md shadow cursor-pointer transition-transform duration-300 hover:scale-101 lg:w-[50%]"
            to={"/app/create/multiple-choices"}
          >
            <div className="flex flex-col gap-1">
              <h3 className="text-xl font-semibold">Multiple Choices</h3>
              <p className="text-sm font-base text-text-secondary">
                Test your knowledge with questions that challenge you to choose
                the correct answer from multiple options.
              </p>
            </div>
          </Link>
          <Link
            className="w-full h-full flex px-4 py-6 gap-2 bg-neutral-bg border border-border rounded-md shadow cursor-pointer transition-transform duration-300 hover:scale-101 lg:w-[50%]"
            to={"/app/create/multiple-choices"}
          >
            <div className="flex flex-col gap-1">
              <h3 className="text-xl font-semibold">Flashcards</h3>
              <p className="text-sm font-base text-text-secondary">
                Practice active recall by flipping cards to reveal the answer,
                one concept at a time.
              </p>
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}

export default Create;
