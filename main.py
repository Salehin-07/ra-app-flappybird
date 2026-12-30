from rconsole_apps import App, File, HTTPError

app = App("flappybird")
app.static("/assets", "assets")


@app.get("/")
def home(req):
    return File(app.root / "index.html")


@app.get("/best")
def best(req):
    return {"best": app.load("best", 0)}


@app.post("/best")
def save_best(req):
    data = req.json()
    score = data.get("score") if isinstance(data, dict) else None
    if type(score) is not int or not 0 <= score <= 100000:
        raise HTTPError(400, "bad score")
    with app.lock:
        top = max(score, app.load("best", 0))
        app.save("best", top)
    return {"best": top}


@app.command("flappy", help="show the Flappy Bird best score")
def flappy(args):
    print("Flappy Bird best score:", app.load("best", 0))


app.run()
