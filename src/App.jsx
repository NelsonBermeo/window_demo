import { useRef } from "react";
import * as pdfjs from "pdfjs-dist"; // pdf.js library import
import workerUrl from "pdfjs-dist/build/pdf.worker.mjs?url"; // From documentation code. Basically we can run rendering the pdf on a seperate thread bc doing that is expensive on the main site thread. We use vite's ?url to grab the file from node_modules

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
//"//mozilla.github.io/pdf.js/build/pdf.worker.mjs"; documentation specified

function App() {
  const pdfRef = useRef(null); // pdf reference
  // references are nice react things because they survive through re renders and we don't want to recreate pdf ref for example on every mouse move. Why use useref for other functionality. It seemed simple i was just following the syntax worked with.
  const recRef = useRef(null); // lets have a reference for the rectangle now
  const startRec = useRef(null); // The starting point of the rectangle
  const finalRec = useRef(null);
  const snappedRec = useRef(null);
  const snapshotFile = useRef(null);

  async function handleFileUpload(event) {
    // Why nelson do we have a function defined in a function. Its a closure function.
    const file = event.target.files[0];

    if (!file) return;

    // most of what is below is documentation following

    // 1. Read the PDF file
    const arrayBuffer = await file.arrayBuffer();

    // 2. Load it into PDF.js
    const pdf = await pdfjs.getDocument({
      data: new Uint8Array(arrayBuffer), // docs show Uint8 is safe in case we run into type compatability issues its the common format expected
    }).promise; // PDF.js relies on promises

    // 3. Get the first page
    const page = await pdf.getPage(1);

    // 4. Determine page dimensions
    const viewport = page.getViewport({ scale: 1.0 });

    // 5. Prepare our canvas
    const canvas = pdfRef.current;
    const context = canvas.getContext("2d");
    // Our canvas needs the viewports scale

    canvas.width = viewport.width;
    canvas.height = viewport.height;
    //Our rec selection area will be the same as the size as the PDF
    const recCanvas = recRef.current;
    recCanvas.width = canvas.width;
    recCanvas.height = canvas.height;

    // 6. Render the PDF page
    await page.render({
      canvasContext: context,
      viewport: viewport,
    }).promise;
  }

  function coordinates(event) {
    // const x = event.nativeEvent.offsetX;
    // const y = event.nativeEvent.offsetY;
    // // console.log("Coordinates:");
    // // console.log(x);
    // // console.log(y);
    // const canvas = recRef.current;
    // const context = canvas.getContext("2d");
    // context.strokeRect(x, y, 200, 100); // method from build in HTML Canvas
    startRec.current = {
      x: event.nativeEvent.offsetX,
      y: event.nativeEvent.offsetY,
    };
  }
  function coordinateDrag(event) {
    if (!startRec.current) {
      return;
    }
    const x = event.nativeEvent.offsetX;
    const y = event.nativeEvent.offsetY;
    const canvas = recRef.current;
    const context = canvas.getContext("2d");
    //We can get the size of rectangle with subtraciton
    const width = x - startRec.current.x;
    const height = y - startRec.current.y;
    context.clearRect(0, 0, canvas.width, canvas.height); // i originally had this function without clear but on every drag it created a new rectangle inside the current rectangle and saw in documentation this function above fill and stroke https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D
    context.strokeRect(startRec.current.x, startRec.current.y, width, height);
    finalRec.current = {
      x: startRec.current.x,
      y: startRec.current.y,
      width: width,
      height: height,
    };
  }

  function mouseUp() {
    startRec.current = null; // not reseting would have the canvas api think we are still dragging
    console.log(finalRec.current);
  }

  function snapshot() {
    const { x, y, width, height } = finalRec.current;
    const canvas = pdfRef.current;
    const snapshotCanvas = snappedRec.current;
    snapshotCanvas.width = width; //update default size
    snapshotCanvas.height = height;
    const context = snapshotCanvas.getContext("2d"); // all of these getcontexts are canvas methods to use the drawing tools like stroke rec etc
    context.drawImage(canvas, x, y, width, height, 0, 0, width, height);
    // To blob is from canvas APIj "Creates a Blob object representing the image contained in the canvas; this file may be cached on the disk or stored in memory at the discretion of the user agent." - https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement
    snapshotCanvas.toBlob((blob) => {
      //documentation has callback function for functionality
      snapshotFile.current = new File([blob], "snapshot.png");
      console.log(snapshotFile.current); // to see in console for sanity sake
    });
  }

  return (
    // Our jsx to render our pdf
    <main>
      <h1>PDF Viewer Test</h1>
      {/* For my non JS savey folks, our input here creates a button that takes in a file, accepts a pdf and when inputted it runs the handleFileUpload function defined above */}
      <input type="file" accept="application/pdf" onChange={handleFileUpload} />
      <div style={{ margin: 20, position: "relative" }}>
        {/* Canvas is a HTML element that lets JS draw graphics. canvas reference is our reference to the pdf and handleFileUpload updates that gloabl variable */}
        <canvas ref={pdfRef}></canvas>
        <canvas
          ref={recRef}
          style={{ position: "absolute", top: 0, left: 0, cursor: "crosshair" }}
          //onMouseDown={coordinates}
          onMouseDown={coordinates}
          onMouseMove={coordinateDrag}
          onMouseUp={mouseUp}
        ></canvas>
      </div>
      <h2>Draw a Rectangle & Make a Snapshot</h2>
      <button onClick={snapshot}>Take Snapshot</button>
      <h2>Snapshot:</h2>
      <canvas ref={snappedRec}></canvas>
    </main>
  );
}

export default App;
